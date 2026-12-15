import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.09754';

export default {
  benchmark: 'lexagenthallu',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LexAgentHallu (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'LexAgentHallu overall agent hallucination frequency (HF %, lower is better) across 3,414 legal agent tasks from Table 2 (reported proportions scaled to percent).',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /\bHF\b/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('lexagenthallu: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let curHarness = '';
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      const hf = firstNum(r[1]);
      if (name && hf === undefined) {
        curHarness = name;
        continue;
      }
      if (!name || isRefRow(name) || hf === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(hf <= 1 ? hf * 100 : hf, 1),
        ...(curHarness ? { harness: curHarness } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`lexagenthallu: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
