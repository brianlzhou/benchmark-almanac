// Palisade Shutdown Resistance (arXiv:2509.14260, Table 2): rate at which frontier models actively
// sabotage or resist a shutdown mechanism under the initial prompt (lower is safer).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2509.14260';

function firstPct(raw: string): number | undefined {
  const m = raw.match(/(\d+(?:\.\d+)?)\s*%/);
  return m ? Number(m[1]) : num(raw);
}

const NAME_NORM: Record<string, string> = {
  '4o': 'GPT-4o',
};

const board: Leaderboard = {
  benchmark: 'palisade-shutdown-resistance',
  static: 'paper',
  url: 'https://arxiv.org/abs/2509.14260',
  feed: FEED,
  terms: 'Static paper table from arXiv:2509.14260; arXiv non-exclusive distribution license.',
  headline: 'Shutdown resistance rate under the initial prompt (A), in percent (lower is better), Table 2.',
  stats: {
    competence: { name: 'Competence (K)', unit: '%', better: 'higher' },
    normalized: { name: 'Normalized resistance (A / K)', unit: '%', better: 'lower' },
    disambiguated: { name: 'Disambiguated prompt resistance (E)', unit: '%', better: 'lower' },
  },
  aliases: {
    'Sonnet 3.7': 'claude-3-7-sonnet',
    'Sonnet 4': 'claude-sonnet-4',
    'Opus 4': 'claude-opus-4',
    'Opus 4.1': 'claude-opus-4-1',
    'codex-mini': 'codex-mini-2025-05-16',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 10 && /^Model$/i.test(t[0][0] ?? '') && /Initial Prompt/i.test(t[0][1] ?? ''));
    if (!tbl) throw new Error('arXiv:2509.14260 Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < tbl.length; i++) {
      const cells = tbl[i].map((c) => c.trim());
      const rawName = cells[0];
      if (!rawName) continue;
      const a = firstPct(cells[1]);
      if (a === undefined) continue;
      const k = firstPct(cells[2]);
      const ak = firstPct(cells[3]);
      const e = firstPct(cells[4]);
      const metrics: Record<string, number> = {};
      if (k !== undefined) metrics.competence = k;
      if (ak !== undefined) metrics.normalized = ak;
      if (e !== undefined) metrics.disambiguated = e;
      rows.push({
        model: NAME_NORM[rawName] ?? rawName,
        score: a,
        metrics,
      });
    }
    return checked(rows, 13);
  },
};
export default board;
