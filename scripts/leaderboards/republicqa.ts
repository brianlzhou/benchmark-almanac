import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.24765';

const SYSTEM_HARNESSES = /^(?:Logic-LM|Aristotle|LogicAgent)$/i;

export default {
  benchmark: 'republicqa',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RepublicQA (arXiv:${ARXIV}, Table 3), distributed under the arXiv.org perpetual non-exclusive license.`,
  headline:
    'Accuracy (%) on RepublicQA across eight logical reasoning methods from Table 3 of arXiv:2509.24765 for Qwen2.5-32B-Instruct (Section 5.1 qwen2.5:32b) and undated GPT-4o (guarded). Higher is better. Prompting modes (Naive, CoT, CR, ToT, SymbCoT) are recorded in setting, while external symbolic-solver and agent frameworks (Logic-LM, Aristotle, LogicAgent) are recorded in harness.',
  aliases: {
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3:/i.test(tbl.caption) && /RepublicQA/i.test(tbl.caption),
    );
    if (!t) throw new Error('republicqa: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 4) continue;
      const method = cleanLtxCell(r[1]);
      if (!method) continue;
      const qwenScore = firstNum(r[2]);
      const gptScore = firstNum(r[3]);
      if (qwenScore === undefined || gptScore === undefined) continue;
      const tag = SYSTEM_HARNESSES.test(method) ? { harness: method } : { setting: method };
      rows.push({
        model: 'Qwen2.5-32B-Instruct',
        ...tag,
        score: qwenScore,
      });
      rows.push({
        model: guardSnapshot('GPT-4o'),
        ...tag,
        score: gptScore,
      });
    }
    if (rows.length !== 16) throw new Error(`republicqa: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
