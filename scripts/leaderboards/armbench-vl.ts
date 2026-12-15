import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.05111';

export default {
  benchmark: 'armbench-vl',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ARMBench-VL (arXiv:${ARXIV}, CC BY-NC-SA 4.0) HTML Table 2.`,
  headline: 'ARMBench-VL average multimodal reward accuracy (%) across Fine-grained Perception (FG), Instruction Following (IF), and Document Understanding (Doc) from Table 2.',
  parts: {
    fg: 'Fine-grained Perception (FG)',
    if: 'Instruction Following (IF)',
    doc: 'Document Understanding (Doc)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Reward Model benchmarks/i.test(x.caption));
    if (!t) throw new Error('armbench-vl: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const fg = firstNum(r[6]), ifScore = firstNum(r[7]), doc = firstNum(r[8]), avg = firstNum(r[9]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      if (fg !== undefined) metrics.fg = round(fg, 1);
      if (ifScore !== undefined) metrics.if = round(ifScore, 1);
      if (doc !== undefined) metrics.doc = round(doc, 1);
      rows.push({
        model: guardSnapshot(raw),
        score: round(avg, 1),
        metrics,
      });
    }
    if (rows.length !== 7) throw new Error(`armbench-vl: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
