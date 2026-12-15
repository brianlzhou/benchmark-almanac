import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/Junjie-Ye/CCTU';
const FEED = 'https://raw.githubusercontent.com/Junjie-Ye/CCTU/main/README.md';

export default {
  benchmark: 'cctu',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official CCTU repository README (arXiv:2603.15309).',
  headline: 'Overall Progress-aware Success Rate (PSR, %) across four tool-use complexity tiers in Thinking and Non-Thinking modes from the official CCTU README, with Overall SR in stats.',
  parts: {
    singleHop: 'Single-Hop PSR',
    parallelSingleHop: 'Parallel Single-Hop PSR',
    multiHop: 'Multi-Hop PSR',
    parallelMultiHop: 'Parallel Multi-Hop PSR',
  },
  stats: {
    overallSr: { name: 'Overall Success Rate (SR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md).filter(
      (g) => g.length >= 10 && /^Models$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Single-Hop/i.test(cleanCell(g[0]?.[1] ?? '')) && /Overall/i.test(cleanCell(g[0]?.[9] ?? '')),
    );
    if (tables.length < 2) throw new Error(`cctu: expected 2 mode tables, got ${tables.length}`);
    const modes: [string, string[][]][] = [
      ['thinking', tables[0]],
      ['non-thinking', tables[1]],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [setting, t] of modes) {
      for (const r of t.slice(2)) {
        const model = guardSnapshot(r[0] ?? '');
        if (!model || isRefRow(model)) continue;
        const psr = firstNum(r[10]);
        if (psr === undefined) continue;
        const metrics: Record<string, number> = {};
        const sh = firstNum(r[2]); if (sh !== undefined) metrics.singleHop = sh;
        const psh = firstNum(r[4]); if (psh !== undefined) metrics.parallelSingleHop = psh;
        const mh = firstNum(r[6]); if (mh !== undefined) metrics.multiHop = mh;
        const pmh = firstNum(r[8]); if (pmh !== undefined) metrics.parallelMultiHop = pmh;
        const sr = firstNum(r[9]); if (sr !== undefined) metrics.overallSr = sr;
        rows.push({ model, setting, score: psr, metrics });
      }
    }
    if (rows.length !== 18) throw new Error(`cctu: expected 18 rows (9x2), got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
