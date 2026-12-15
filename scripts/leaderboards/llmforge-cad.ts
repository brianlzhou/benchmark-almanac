import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.05573';

// Section 3 explicitly specifies exact evaluated checkpoints:
// Llama-3.3-70B-Instruct, DeepSeek-V3.2, INTELLECT-3, Qwen3-235B-A22B-Instruct,
// Gemma-3-27B-IT, GLM-4.5, and MiniMax-M2.1.
const MODEL_MAP: Record<string, string> = {
  'Qwen3-235B-A22B': 'Qwen3-235B-A22B-Instruct',
  'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
  'Gemma-3-27B': 'Gemma-3-27B',
  INTELLECT: 'INTELLECT-3',
};

export default {
  benchmark: 'llmforge-cad',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LLMForge (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  headline:
    'Mean four-axis IterTracer validity score (%, scaled from 0 to 1) across 97 parametric 3D CAD design problems from Table 1, with IterVision five-axis score in parts and mesh success rates, VLM semantic score, and average refinement rounds in stats.',
  parts: {
    iterVision: { name: 'IterVision Mean Score (5-Axis)', group: 'Pipeline' },
  },
  stats: {
    iterTracerSr: { name: 'IterTracer Mesh Success Rate', unit: '%', better: 'higher' },
    iterVisionSr: { name: 'IterVision Mesh Success Rate', unit: '%', better: 'higher' },
    vlmScore: { name: 'IterVision VLM Semantic Score', unit: '%', better: 'higher' },
    iterTracerRounds: { name: 'IterTracer Mean Rounds', unit: 'count', better: 'lower' },
    iterVisionRounds: { name: 'IterVision Mean Rounds', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /Model performance summary/i.test(x.caption),
    );
    if (!t1) throw new Error('llmforge-cad: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const itMean = firstNum(r[1]);
      const itSr = firstNum(r[3]);
      const itRounds = firstNum(r[4]);
      const ivMean = firstNum(r[5]);
      const ivSr = firstNum(r[7]);
      const ivRounds = firstNum(r[8]);
      const vlm = firstNum(r[9]);
      if (itMean === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const metrics: Record<string, number> = {};
      if (ivMean !== undefined) metrics.iterVision = round(ivMean * 100, 2);
      if (itSr !== undefined) metrics.iterTracerSr = round(itSr * 100, 2);
      if (ivSr !== undefined) metrics.iterVisionSr = round(ivSr * 100, 2);
      if (vlm !== undefined) metrics.vlmScore = round(vlm * 100, 2);
      if (itRounds !== undefined) metrics.iterTracerRounds = round(itRounds, 2);
      if (ivRounds !== undefined) metrics.iterVisionRounds = round(ivRounds, 2);

      rows.push({
        model,
        score: round(itMean * 100, 2),
        metrics,
      });
    }

    if (rows.length < 7) throw new Error(`llmforge-cad: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
