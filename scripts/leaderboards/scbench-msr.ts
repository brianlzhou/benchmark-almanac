import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2412.10319';
export default {
  benchmark: 'scbench-msr', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'Multi-turn average over the four capability groups. Multi-request results are separate metrics.',
  parts: { string: 'String retrieval', semantic: 'Semantic retrieval', global: 'Global information', multitask: 'Multi-tasking' },
  stats: { multiRequest: { name: 'Multi-request average', unit: 'score', better: 'higher' } },
  async fetch() {
    const ts = paperTables(await paperHtml(feed)).map(grid).filter(t => t[0]?.[0] === 'Methods' && t[0]?.includes('Multi-turn Mode') && t[1]?.[5] === 'AVG.');
    if (ts.length !== 1) throw new Error('SCBench mode comparison table changed');
    const methods = new Set(['A-shape', 'Tri-shape', 'MInference', 'StreamingLLM', 'SnapKV', 'LLMLingua-2']);
    let model = '';
    const rows: LeaderboardRow[] = [];
    for (const r of ts[0].slice(2)) {
      if (r.length !== 11) throw new Error('SCBench table width changed');
      const method = methods.has(r[0]);
      if (!method) model = r[0];
      if (!model) throw new Error('SCBench method lacks model');
      rows.push({ model, setting: method ? r[0] : 'Full attention', score: numberCell(r[5]), metrics: {
        string: numberCell(r[1]), semantic: numberCell(r[2]), global: numberCell(r[3]), multitask: numberCell(r[4]), multiRequest: numberCell(r[10]),
      } });
    }
    return checked(rows, 20);
  },
} satisfies Leaderboard;
