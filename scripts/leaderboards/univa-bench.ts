import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.08521';

export default {
  benchmark: 'univa-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UniVA-Bench (arXiv:${ARXIV}, Table 2a), licensed under CC BY-NC-ND 4.0.`,
  headline:
    'LongVideo Understanding accuracy score (0-to-1 scale) on UniVA-Bench in Table 2(a) of the UniVA paper (arXiv:2511.08521). Higher is better. Undated GPT-4o and Gemini 2.5 Pro are guarded.',
  aliases: {
    'InternVL3-38B': 'internvl3-38b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /LongVideo Understanding/i.test(tbl.caption) &&
        tbl.rows.some((r) => /InternVL3-38B/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('univa-bench: Table 2a not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = cleanLtxCell(r[0] ?? '');
      const acc = firstNum(r[1]);
      if (!raw || acc === undefined) continue;
      rows.push({
        model: guardSnapshot(raw),
        score: acc,
      });
    }
    if (rows.length !== 5) throw new Error(`univa-bench: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
