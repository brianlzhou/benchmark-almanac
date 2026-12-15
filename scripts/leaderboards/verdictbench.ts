import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.28369';

// Section 5 Baselines explicitly identifies Gemini-3-Pro-Preview,
// Gemini-2.5-Flash-Lite-Nothinking, Doubao-Seed-1.6, Claude-Opus-4.5, GPT-5.2,
// Grok-4, Llama-3.2-90B-Vision-Instruct, and Qwen3-VL-235B-Instruct.
// Text-only LLM baselines and LLM court simulators omit visual evidence per Appendix C.1 and are excluded.
const MODEL_MAP: Record<string, string> = {
  'Gemini-3-Pro': 'Gemini 3 Pro',
  'Gemini-2.5-Flash-Lite': 'Gemini 2.5 Flash-Lite',
  'Doubao-Seed-1.6': 'Doubao-Seed-1.6',
  'Claude-Opus-4.5': 'Claude Opus 4.5',
  'GPT-5.2': 'GPT-5.2',
  'Grok-4': 'Grok 4',
  'Qwen3-VL-235B': 'Qwen3-VL-235B-A22B-Instruct',
  'Llama-3.2-90B-Vision': 'Llama 3.2 90B',
  Ours: 'CyberJurors',
};

export default {
  benchmark: 'verdictbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VerdictBench / CyberJurors (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline:
    'Dispute verdict accuracy (%) on the VerdictBench multimodal test split from Table 2 (paper reports 0 to 1, scaled by 100), with F1, recall, precision, vote-prediction error, and total test tokens in stats. Text-only LLM baselines and LLM court simulators that omit visual evidence (Appendix C.1) are excluded.',
  stats: {
    weightedF1: { name: 'Weighted F1', unit: 'score', better: 'higher' },
    macroF1: { name: 'Macro F1', unit: 'score', better: 'higher' },
    macroRecall: { name: 'Macro Recall', unit: '%', better: 'higher' },
    macroPrecision: { name: 'Macro Precision', unit: '%', better: 'higher' },
    mae: { name: 'Vote Prediction MAE', unit: 'score', better: 'lower' },
    rmse: { name: 'Vote Prediction RMSE', unit: 'score', better: 'lower' },
    totalTokens: { name: 'Total Test Tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Five Types Baselines/i.test(x.caption),
    );
    if (!t) throw new Error('verdictbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const rawType = (r[0] ?? '').trim();
      const rawMethod = (r[1] ?? '').trim();
      const acc = firstNum(r[2]);
      if (!rawMethod || acc === undefined) continue;
      if (
        /^(Closed|Open)\s+LLM$/i.test(rawType) ||
        rawMethod === 'ChatEval' ||
        rawMethod === 'AgentCourt'
      ) {
        continue;
      }

      const mapped = MODEL_MAP[rawMethod] ?? rawMethod;
      const model = guardSnapshot(mapped);
      const setting = rawMethod === 'Gemini-2.5-Flash-Lite' ? 'no thinking' : undefined;

      const metrics: Record<string, number> = {};
      const wf1 = firstNum(r[3]);
      const f1 = firstNum(r[4]);
      const rec = firstNum(r[5]);
      const prec = firstNum(r[6]);
      const mae = firstNum(r[7]);
      const rmse = firstNum(r[8]);
      const tok = firstNum(r[9]);

      if (wf1 !== undefined) metrics.weightedF1 = round(wf1, 4);
      if (f1 !== undefined) metrics.macroF1 = round(f1, 4);
      if (rec !== undefined) metrics.macroRecall = round(rec * 100, 2);
      if (prec !== undefined) metrics.macroPrecision = round(prec * 100, 2);
      if (mae !== undefined) metrics.mae = round(mae, 4);
      if (rmse !== undefined) metrics.rmse = round(rmse, 4);
      if (tok !== undefined) metrics.totalTokens = Math.round(tok);

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(acc * 100, 2),
        metrics,
      });
    }

    if (rows.length !== 9) throw new Error(`verdictbench: expected 9 multimodal rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
