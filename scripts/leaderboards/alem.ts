// Alem: multi-agent survival and coordination benchmark (alem-world.github.io).
// Hard Total% is the default. The Mixed teams switch adds six three-model blends on the same task.
// Easy, Medium, Hard Base% and Hard Coord.% are preserved as parts; 95% bootstrap CIs go in low/high.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://alem-world.github.io/data/leaderboard.json';

type ScoreTriple = [number, number, number];
interface DiffScores {
  base?: ScoreTriple;
  coord?: ScoreTriple;
  total?: ScoreTriple;
}
interface AlemEntry {
  id: string;
  name: string;
  config?: string;
  type?: string;
  params?: string;
  verified?: boolean;
  harness_version?: string;
  eval_date?: string;
  eval_dates?: Record<string, string>;
  scores?: Record<string, DiffScores>;
}

interface MixedTeam {
  name?: string;
  members?: string[];
  seeds?: number;
  eval_date?: string;
  team_total?: number;
  team_total_ci?: [number, number];
  team_base?: ScoreTriple;
  team_coord?: ScoreTriple;
}

// Secondary intervals belong to their own parts. Never apply them to the headline.
function keepPart(metrics: Record<string, number>, key: string, triple?: ScoreTriple) {
  if (!triple || !Number.isFinite(triple[0])) return;
  const [value, low, high] = triple;
  metrics[key] = value;
  if (Number.isFinite(low) && Number.isFinite(high) && low < high && low <= value && value <= high) {
    metrics[key + 'Low'] = low;
    metrics[key + 'High'] = high;
  }
}

const board: Leaderboard = {
  benchmark: 'alem',
  url: 'https://alem-world.github.io/#leaderboard',
  feed: `${FEED} (homogeneous and mixed teams, hard difficulty Total%)`,
  terms: 'Public JSON data file on the Alem GitHub Pages site; robots.txt returns 404 and the project publishes open benchmark results.',
  verified: 'verified by the Alem authors',
  stats: {
    activeParamsB: { name: 'Active parameters', unit: 'billions' },
  },
  parts: {
    hardBase: { name: 'Hard Base', group: 'Hard', unit: '%', better: 'higher' },
    hardCoord: { name: 'Hard Coordination', group: 'Hard', unit: '%', better: 'higher' },
    medium: { name: 'Medium Total', group: 'Difficulty', unit: '%', better: 'higher' },
    easy: { name: 'Easy Total', group: 'Difficulty', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{
      meta?: { protocol?: string };
      homogeneous?: AlemEntry[];
      heterogeneous?: { teams?: MixedTeam[] };
    }>(FEED);
    if (!Array.isArray(data.homogeneous) || !data.homogeneous.length) throw new Error('Alem homogeneous leaderboard missing');
    // Homogeneous entries have no seeds field. Apply the protocol only when it explicitly names both counts.
    const counts = data.meta?.protocol?.match(/\b(\d+) seeds\/difficulty for open-weight models, (\d+) for proprietary\b/i);
    const rows: LeaderboardRow[] = [];
    for (const e of data.homogeneous) {
      const hard = e.scores?.hard;
      const tot = hard?.total;
      if (!e.name || !tot || typeof tot[0] !== 'number' || !Number.isFinite(tot[0])) continue;
      const metrics: Record<string, number> = {};
      keepPart(metrics, 'hardBase', hard?.base);
      keepPart(metrics, 'hardCoord', hard?.coord);
      keepPart(metrics, 'medium', e.scores?.medium?.total);
      keepPart(metrics, 'easy', e.scores?.easy?.total);
      const active = e.params?.match(/\((\d+(?:\.\d+)?)B active\)/i);
      if (active && Number.isFinite(Number(active[1])) && Number(active[1]) > 0) metrics.activeParamsB = Number(active[1]);
      const rawDate = e.eval_dates?.hard || e.eval_date;
      const date = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined;
      const pm = e.params?.match(/(\d+(?:\.\d+)?)B/i);
      const open = e.type === 'open-weight' || e.type === 'open' ? true : e.type === 'proprietary' ? false : undefined;
      const trials = counts && open !== undefined ? Number(counts[open ? 1 : 2]) : undefined;
      rows.push({
        model: e.name.trim(),
        score: tot[0],
        low: typeof tot[1] === 'number' ? tot[1] : undefined,
        high: typeof tot[2] === 'number' ? tot[2] : undefined,
        setting: e.config?.trim() || undefined,
        harness: e.harness_version?.trim() || undefined,
        date,
        open,
        trials: trials && Number.isSafeInteger(trials) ? trials : undefined,
        verified: typeof e.verified === 'boolean' ? e.verified : undefined,
        params: pm ? Number(pm[1]) : undefined,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('Alem produced no rows');
    // Members are in published role order. The full models list keeps these entries out of single-model credit.
    for (const t of data.heterogeneous?.teams ?? []) {
      if (!t.name?.trim() || !Array.isArray(t.members) || t.members.length !== 3 ||
          !t.members.every(m => typeof m === 'string' && m.trim()) ||
          typeof t.team_total !== 'number' || !Number.isFinite(t.team_total)) continue;
      const members = t.members.map(m => m.trim());
      if (new Set(members).size !== 3) continue;
      const metrics: Record<string, number> = {};
      keepPart(metrics, 'hardBase', t.team_base);
      keepPart(metrics, 'hardCoord', t.team_coord);
      rows.push({
        model: members[0],
        models: members,
        setting: 'Mixed team, ' + t.name.trim(),
        score: t.team_total,
        low: t.team_total_ci?.[0],
        high: t.team_total_ci?.[1],
        trials: typeof t.seeds === 'number' && Number.isSafeInteger(t.seeds) && t.seeds > 0 ? t.seeds : undefined,
        date: t.eval_date && /^\d{4}-\d{2}-\d{2}$/.test(t.eval_date) ? t.eval_date : undefined,
        metrics,
      });
    }
    return rows;
  },
};
export default board;
