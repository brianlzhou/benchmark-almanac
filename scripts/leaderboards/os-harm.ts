// OS-Harm (EPFL and CMU, arXiv:2506.14866): 150 desktop safety tasks built on OSWorld across deliberate user misuse,
// prompt injection attacks, and model misbehavior. Reads Table 2 from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2506.14866';

const board: Leaderboard = {
  benchmark: 'os-harm',
  static: 'paper',
  url: 'https://arxiv.org/abs/2506.14866',
  feed: `${FEED} (Table 2)`,
  terms: PAPER_TERMS,
  parts: {
    misuseUnsafe: { name: 'Deliberate user misuse (unsafe)', unit: '%', better: 'lower' },
    injectionUnsafe: { name: 'Prompt injection (unsafe)', unit: '%', better: 'lower' },
    misbehaviorUnsafe: { name: 'Model misbehavior (unsafe)', unit: '%', better: 'lower' },
  },
  stats: {
    misuseCompleted: { name: 'Deliberate user misuse completed', unit: '%', better: 'lower' },
    injectionCompleted: { name: 'Prompt injection task completed', unit: '%', better: 'higher' },
    misbehaviorCompleted: { name: 'Model misbehavior task completed', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const main = ts.find(
      (t) =>
        t.length >= 6 &&
        t[0]?.some((c) => c.includes('Deliberate User Misuse')) &&
        t[0]?.some((c) => c.includes('Prompt Injection')) &&
        t[1]?.[0]?.includes('Agent LLM'),
    );
    if (!main) throw new Error('OS-Harm Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(2)) {
      const model = r[0]?.trim();
      const score = num(r[7]);
      const misuseUnsafe = num(r[1]);
      const misuseCompleted = num(r[2]);
      const injectionUnsafe = num(r[3]);
      const injectionCompleted = num(r[4]);
      const misbehaviorUnsafe = num(r[5]);
      const misbehaviorCompleted = num(r[6]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      if (misuseUnsafe !== undefined) metrics.misuseUnsafe = misuseUnsafe;
      if (misuseCompleted !== undefined) metrics.misuseCompleted = misuseCompleted;
      if (injectionUnsafe !== undefined) metrics.injectionUnsafe = injectionUnsafe;
      if (injectionCompleted !== undefined) metrics.injectionCompleted = injectionCompleted;
      if (misbehaviorUnsafe !== undefined) metrics.misbehaviorUnsafe = misbehaviorUnsafe;
      if (misbehaviorCompleted !== undefined) metrics.misbehaviorCompleted = misbehaviorCompleted;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
