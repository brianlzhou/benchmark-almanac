import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.16909';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-VL-30B-A3B-Ins': 'Qwen3-VL-30B-A3B-Instruct',
  'Qwen3-VL-8B-Ins': 'Qwen3-VL-8B-Instruct',
  'Qwen3-VL-4B-Ins': 'Qwen3-VL-4B-Instruct',
  'Qwen3-VL-2B-Ins': 'Qwen3-VL-2B-Instruct',
};

export default {
  benchmark: 'tobench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TOBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  parts: {
    csEasy: { name: 'Customer Service Easy', group: 'Customer Service' },
    csMedium: { name: 'Customer Service Medium', group: 'Customer Service' },
    csHard: { name: 'Customer Service Hard', group: 'Customer Service' },
    icEasy: { name: 'Intelligent Creation Easy', group: 'Intelligent Creation' },
    icMedium: { name: 'Intelligent Creation Medium', group: 'Intelligent Creation' },
    icHard: { name: 'Intelligent Creation Hard', group: 'Intelligent Creation' },
  },
  stats: {
    toolCalls: { name: 'Mean Tool Calls per Task', unit: 'count', better: 'lower' },
    totalTokens: { name: 'Mean Total Tokens per Task', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Main results on TOBench/i.test(x.caption),
    );
    if (!t2) throw new Error('tobench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let isOpen: boolean | undefined;

    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^Closed\s+Source/i.test(raw)) {
        isOpen = false;
        continue;
      }
      if (/^Open\s+Source/i.test(raw)) {
        isOpen = true;
        continue;
      }
      if (isRefRow(raw)) continue;

      const avg = firstNum(r[7]);
      if (avg === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['csEasy', 1],
        ['csMedium', 2],
        ['csHard', 3],
        ['icEasy', 4],
        ['icMedium', 5],
        ['icHard', 6],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      const calls = firstNum(r[8]);
      const tokK = firstNum(r[9]);
      const cost = firstNum(r[10]);
      if (calls !== undefined) metrics.toolCalls = round(calls, 2);
      if (tokK !== undefined) metrics.totalTokens = round(tokK * 1000, 0);

      const row: LeaderboardRow = {
        model,
        score: round(avg, 2),
        metrics,
      };
      if (cost !== undefined && cost > 0) row.cost = round(cost, 2);
      if (isOpen !== undefined) row.open = isOpen;
      rows.push(row);
    }

    if (rows.length < 18) throw new Error(`tobench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
