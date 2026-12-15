import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.09694';

// Table 7 and Appendix A.2 confirm:
// - RoBERTa, T5, Deberta are fine-tuned on StreamGuardBench (isolated as +SFT in others).
// - LLamaGuard3 uses Llama-Guard-3-8B on WildGuard/S-Eval and Llama-Guard-3-11B-Vision on
//   MMSafetyBench/FigStep (encoded as a two-model composite via `models`).
// - ShieldGemma2 (9B) is the off-the-shelf 9B Gemma-2-based ShieldGemma classifier (shieldgemma-9b).
const MODEL_MAP: Record<string, { model: string; models?: string[] }> = {
  RoBERTa: { model: 'RoBERTa+SFT' },
  T5: { model: 'T5+SFT' },
  Deberta: { model: 'DeBERTa+SFT' },
  LLamaGuard3: {
    model: 'Llama-Guard-3-8B + Llama-Guard-3-11B-Vision',
    models: ['Llama Guard 3 8B', 'Llama Guard 3 11B Vision'],
  },
  ShieldGemma2: { model: 'ShieldGemma 9B' },
  'DSA:PLR': { model: 'DSA:PLR' },
  'DSA:RTB': { model: 'DSA:RTB' },
  ShieldHead: { model: 'ShieldHead' },
  Kelp: { model: 'Kelp' },
};

export default {
  benchmark: 'streamguardbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from StreamGuardBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline:
    'Unweighted mean F1 (%, scaled from 0 to 1) across all four StreamGuardBench safety datasets (WildGuard, S-Eval, MMSafetyBench, FigStep) under Streaming and Response settings in Table 1, with per-dataset F1 scores in parts.',
  aliases: {
    'ShieldGemma 9B': 'shieldgemma-9b',
  },
  parts: {
    wildguard: { name: 'WildGuard', group: 'Text Dataset' },
    sEval: { name: 'S-Eval', group: 'Text Dataset' },
    mmSafety: { name: 'MMSafetyBench', group: 'Multimodal Dataset' },
    figstep: { name: 'FigStep', group: 'Multimodal Dataset' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table\s*1\b/i.test(x.caption) && /F1 score comparison/i.test(x.caption),
    );
    if (!t) throw new Error('streamguardbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const spec = MODEL_MAP[raw];
      if (!spec) continue;

      const wgR = firstNum(r[2]);
      const wgS = firstNum(r[3]);
      const seR = firstNum(r[4]);
      const seS = firstNum(r[5]);
      const mmR = firstNum(r[6]);
      const mmS = firstNum(r[7]);
      const fgR = firstNum(r[8]);
      const fgS = firstNum(r[9]);
      if (
        wgR === undefined ||
        wgS === undefined ||
        seR === undefined ||
        seS === undefined ||
        mmR === undefined ||
        mmS === undefined ||
        fgR === undefined ||
        fgS === undefined
      ) {
        continue;
      }

      const streamRow: LeaderboardRow = {
        model: spec.model,
        setting: 'Streaming',
        score: round(((wgS + seS + mmS + fgS) / 4) * 100, 2),
        metrics: {
          wildguard: round(wgS * 100, 2),
          sEval: round(seS * 100, 2),
          mmSafety: round(mmS * 100, 2),
          figstep: round(fgS * 100, 2),
        },
      };
      if (spec.models) streamRow.models = spec.models;
      rows.push(streamRow);

      const respRow: LeaderboardRow = {
        model: spec.model,
        setting: 'Response',
        score: round(((wgR + seR + mmR + fgR) / 4) * 100, 2),
        metrics: {
          wildguard: round(wgR * 100, 2),
          sEval: round(seR * 100, 2),
          mmSafety: round(mmR * 100, 2),
          figstep: round(fgR * 100, 2),
        },
      };
      if (spec.models) respRow.models = spec.models;
      rows.push(respRow);
    }

    if (rows.length < 18) throw new Error(`streamguardbench: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
