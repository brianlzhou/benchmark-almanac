// LiveCraft: real-time Minecraft agent benchmark.
// Reads data/results.json and aggregates the default LiveCraft-Lite (29 tasks) Screen-RT track per assets/common.js.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://livecraft-benchmark.github.io/#leaderboard';
const FEED = 'https://livecraft-benchmark.github.io/data/results.json';

interface LiveCraftRun {
  score: number;
  deaths?: number | null;
  turns?: number | null;
  cost?: number | null;
  output_tokens?: number | null;
}

interface LiveCraftCell {
  n: number;
  total: number;
  tasks: Record<string, LiveCraftRun>;
}

interface LiveCraftModel {
  id: string;
  name: string;
  harness?: string;
  effort?: string;
  ranked?: boolean;
}

interface LiveCraftData {
  generated?: string;
  models: LiveCraftModel[];
  scores: Record<string, Record<string, Record<string, LiveCraftCell>>>;
}

const OTHER_SETTINGS: [string, string, string][] = [
  ['screen-tb', 'screenTb', 'Screen-TB'],
  ['basic-rt', 'basicRt', 'Basic-RT'],
  ['basic-tb', 'basicTb', 'Basic-TB'],
  ['macro-rt', 'macroRt', 'Macro-RT'],
  ['macro-tb', 'macroTb', 'Macro-TB'],
];

const meanOf = (runs: LiveCraftRun[]) => (runs.length ? runs.reduce((a, r) => a + r.score, 0) / runs.length : undefined);

const board: Leaderboard = {
  benchmark: 'livecraft',
  url: PAGE,
  feed: FEED,
  headline: 'LiveCraft evaluates six interface and timing settings on LiveCraft-Lite (29 tasks), so the headline uses the default Screen-RT mean score (%).',
  terms: 'Public static GitHub Pages leaderboard published by the LiveCraft authors.',
  harnesses: 'system',
  costPer: 'run',
  parts: {
    mainline: { name: 'Survival stages', group: 'Track', unit: '%' },
    lite: { name: 'Lite maps', group: 'Track', unit: '%' },
    longhorizon: { name: 'Continuous mainline', group: 'Track', unit: '%' },
    full: { name: 'Full maps', group: 'Track', unit: '%' },
  },
  stats: {
    ...Object.fromEntries(OTHER_SETTINGS.map(([, k, name]) => [k, { name, unit: '%' as const, better: 'higher' as const }])),
    solved: { name: 'Tasks solved', unit: 'count', better: 'higher', note: 'Runs reaching a full score of 100 on LiveCraft-Lite Screen-RT.' },
    deaths: { name: 'Mean deaths per run', unit: 'score', better: 'lower' },
    turns: { name: 'Mean turns per run', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<LiveCraftData>(FEED);
    const date = data.generated && /^\d{4}-\d{2}-\d{2}$/.test(data.generated) ? data.generated : undefined;
    const rows: LeaderboardRow[] = [];
    for (const m of data.models ?? []) {
      if (m.ranked === false) continue;
      const getRuns = (track: string, setting: string): LiveCraftRun[] => {
        const cell = data.scores?.[track]?.[m.id]?.[setting];
        if (!cell || cell.n < cell.total) return [];
        return Object.values(cell.tasks ?? {});
      };
      const suiteRuns = (setting: string) => {
        const a = getRuns('mainline', setting);
        const b = getRuns('lite', setting);
        const c = getRuns('longhorizon', setting);
        return a.length && b.length && c.length ? [...a, ...b, ...c] : [];
      };
      const primary = suiteRuns('screen-rt');
      const score = meanOf(primary);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const mMain = meanOf(getRuns('mainline', 'screen-rt'));
      const mLite = meanOf(getRuns('lite', 'screen-rt'));
      const mLong = meanOf(getRuns('longhorizon', 'screen-rt'));
      const mFull = meanOf(getRuns('full', 'screen-rt'));
      if (mMain !== undefined) metrics.mainline = Number(mMain.toFixed(2));
      if (mLite !== undefined) metrics.lite = Number(mLite.toFixed(2));
      if (mLong !== undefined) metrics.longhorizon = Number(mLong.toFixed(2));
      if (mFull !== undefined) metrics.full = Number(mFull.toFixed(2));
      for (const [sid, key] of OTHER_SETTINGS) {
        const v = meanOf(suiteRuns(sid));
        if (v !== undefined) metrics[key] = Number(v.toFixed(2));
      }
      metrics.solved = primary.filter((r) => r.score >= 100).length;
      const deaths = primary.filter((r) => typeof r.deaths === 'number');
      if (deaths.length) metrics.deaths = Number((deaths.reduce((a, r) => a + r.deaths!, 0) / deaths.length).toFixed(2));
      const turns = primary.filter((r) => typeof r.turns === 'number');
      if (turns.length) metrics.turns = Number((turns.reduce((a, r) => a + r.turns!, 0) / turns.length).toFixed(1));
      const hasAllCost = primary.every((r) => typeof r.cost === 'number');
      const cost = hasAllCost ? primary.reduce((a, r) => a + r.cost!, 0) : undefined;
      const setting = ['Screen-RT', m.effort].filter(Boolean).join(', ');
      rows.push({
        model: guardAmbiguousModel(m.name, date),
        score: Number(score.toFixed(2)),
        setting,
        ...(m.harness ? { harness: m.harness } : {}),
        ...(date ? { date } : {}),
        ...(cost !== undefined && cost > 0 ? { cost } : {}),
        metrics,
      });
    }
    if (rows.length < 4) throw new Error(`LiveCraft has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
