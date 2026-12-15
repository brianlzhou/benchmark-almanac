import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.09679';

// Appendix explicitly identifies MedGemma as MedGemma 1.5 4B, LLaVA-OV as 7B, and Qwen3.5-35B as 35B(3B) MoE.
// Qwen3-VL-4B and Qwen3-VL-8B do not specify Instruct vs Thinking checkpoints.
// All 3D FT and 2D FT LoRA models are fine-tuned on DeepTumorVQA and kept distinct from base models.
const ZERO_SHOT_MAP: Record<string, string> = {
  HuatuoGPT: 'HuatuoGPT-Vision-7B',
  'InternVL3-8B': 'InternVL3-8B',
  'LLaVA-Med': 'LLaVA-Med-7B',
  'LLaVA-OV': 'LLaVA-OneVision 7B',
  'MedGemma 2D': 'MedGemma 1.5 4B',
  'MedGemma 3D': 'MedGemma 1.5 4B',
  'Meissa-4B': 'Meissa-4B',
  'Qwen3-VL-4B': 'Qwen3-VL-4B',
  'Qwen3-VL-8B': 'Qwen3-VL-8B',
  'Qwen3.5-9B': 'Qwen3.5-9B',
  'Qwen3.5-35B': 'Qwen3.5-35B-A3B',
  'Gemini-3-Flash': 'Gemini 3 Flash',
};

export default {
  benchmark: 'deeptumorvqa-2-0',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DeepTumorVQA 2.0 (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY 4.0.`,
  headline:
    'Overall multiple-choice accuracy (%) across 10,000 CT tumor reasoning questions from Table 3, with four question-type accuracies in parts and inference latency per sample in stats.',
  parts: {
    recognition: { name: 'Recognition', group: 'Question Type' },
    measurement: { name: 'Measurement', group: 'Question Type' },
    visualReasoning: { name: 'Visual Reasoning', group: 'Question Type' },
    medicalReasoning: { name: 'Medical Reasoning', group: 'Question Type' },
  },
  stats: {
    secPerSample: { name: 'Latency per Sample', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /DeepTumorVQA/i.test(x.caption),
    );
    if (!t) throw new Error('deeptumorvqa-2-0: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const cat = (r[0] ?? '').trim();
      const rawModel = (r[1] ?? '').trim();
      const overall = firstNum(r[5]);
      if (!rawModel || overall === undefined) continue;
      if (/^Hum\./i.test(cat) || isRefRow(rawModel) || /radiologist/i.test(rawModel)) continue;

      let model: string;
      let setting: string | undefined;

      if (/^3D FT/i.test(cat)) {
        model = `${rawModel} (DeepTumorVQA 3D FT)`;
      } else if (/^2D FT/i.test(cat)) {
        model = `${rawModel} (DeepTumorVQA LoRA)`;
      } else if (/^3D ZS/i.test(cat)) {
        model = rawModel;
      } else if (/^Video/i.test(cat)) {
        const base = rawModel.replace(/\s*\((?:video|vid\.?)\)\s*$/i, '').trim();
        model = guardSnapshot(ZERO_SHOT_MAP[base] ?? base);
        setting = 'video';
      } else {
        model = guardSnapshot(ZERO_SHOT_MAP[rawModel] ?? rawModel);
        if (rawModel === 'MedGemma 3D') setting = '85-slice RGB';
      }

      const metrics: Record<string, number> = {};
      const recog = firstNum(r[6]);
      const meas = firstNum(r[7]);
      const visR = firstNum(r[8]);
      const medR = firstNum(r[9]);
      const lat = firstNum(r[10]);

      if (recog !== undefined) metrics.recognition = round(recog, 2);
      if (meas !== undefined) metrics.measurement = round(meas, 2);
      if (visR !== undefined) metrics.visualReasoning = round(visR, 2);
      if (medR !== undefined) metrics.medicalReasoning = round(medR, 2);
      if (lat !== undefined) metrics.secPerSample = round(lat, 2);

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length < 27) throw new Error(`deeptumorvqa-2-0: expected >=27 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
