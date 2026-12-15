import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.24932';

const MODEL_MAP: Record<string, string> = {
  'Claude 4 Sonnet': 'Claude Sonnet 4',
  'Qwen QwQ 32B': 'QwQ-32B',
  'Mistral Small 24B it': 'Mistral Small 24B (version unspecified)',
  'Llama 3.3 70B': 'Llama-3.3-70B-Instruct',
  'Gemma 3 27B it': 'Gemma-3-27B-IT',
};

export default {
  benchmark: 'riddlebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RiddleBench (arXiv:${ARXIV}) HTML Table 2, licensed under CC0 1.0 (CC Zero).`,
  headline:
    'Overall accuracy (%) across all 1,737 English logic puzzles on RiddleBench from Table 2, with Sequential Reasoning, Seating Arrangement, Blood Relations, and Coding-Decoding accuracies in parts.',
  parts: {
    sequentialReasoning: { name: 'Sequential Reasoning', group: 'Category' },
    seatingArrangement: { name: 'Seating Arrangement', group: 'Category' },
    bloodRelations: { name: 'Blood Relations', group: 'Category' },
    codingDecoding: { name: 'Coding-Decoding', group: 'Category' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /RiddleBench/i.test(x.caption),
    );
    if (!t) throw new Error('riddlebench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const overall = firstNum(r[1]);
      if (overall === undefined) continue;

      const sr = firstNum(r[2]);
      const sa = firstNum(r[3]);
      const br = firstNum(r[4]);
      const cd = firstNum(r[5]);

      const metrics: Record<string, number> = {};
      if (sr !== undefined) metrics.sequentialReasoning = round(sr, 2);
      if (sa !== undefined) metrics.seatingArrangement = round(sa, 2);
      if (br !== undefined) metrics.bloodRelations = round(br, 2);
      if (cd !== undefined) metrics.codingDecoding = round(cd, 2);

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      rows.push({
        model,
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`riddlebench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
