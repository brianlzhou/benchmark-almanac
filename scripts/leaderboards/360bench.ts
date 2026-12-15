import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.16179';

// Section 5.2: DC^2, ZoomEye, Omni-CoT, and Free360 are training-free methods built on Qwen2.5-VL-7B;
// SEAL, VisCoT-7B-336, and DeepEyes are evaluated using their official fine-tuned models.
const QWEN_HARNESS: Record<string, string> = {
  'DC': 'DC2',
  'ZoomEye': 'ZoomEye',
  'Omni-CoT': 'Omni-CoT',
  'Free360 (Ours)': 'Free360',
};

function normModel(raw: string): { model: string; harness?: string } {
  const s = cleanText(raw);
  if (QWEN_HARNESS[s]) return { model: 'Qwen2.5-VL-7B-Instruct', harness: QWEN_HARNESS[s] };
  if (s === 'Qwen2.5-VL-7B') return { model: 'Qwen2.5-VL-7B-Instruct' };
  if (s === 'GPT-4o') return { model: 'GPT-4o (snapshot unspecified)' };
  if (s === 'Gemini Flash 2.5') return { model: 'Gemini 2.5 Flash (snapshot unspecified)' };
  if (s === 'Gemini Pro 2.5') return { model: 'Gemini 2.5 Pro (snapshot unspecified)' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: '360bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main evaluation of MLLMs and enhancement methods across ERP, CMP, and Hybrid projections (Table 3) in 360Bench (arXiv:2603.16179, CC BY 4.0).',
  headline: 'Overall accuracy (%) across 1,532 human-annotated 7K 360-degree panoramic VQA questions spanning seven tasks under EquiRectangular (ERP), CubeMap (CMP), and Hybrid projections.',
  harnesses: 'system',
  parts: {
    fpAvg: { name: 'Fine-Grained Perception', unit: '%', better: 'higher', note: 'Average Fine-Grained Perception (FP-IR and FP-IC) accuracy (%, Table 3).' },
    ppAvg: { name: 'Projection-Distorted Perception', unit: '%', better: 'higher', note: 'Average Projection-Distorted Perception (PP-IR and PP-IC) accuracy (%, Table 3).' },
    srAvg: { name: 'Spatial Reasoning', unit: '%', better: 'higher', note: 'Average Spatial Reasoning (SR-Os and SR-OV) accuracy (%, Table 3).' },
    dg: { name: 'Direction Giving', unit: '%', better: 'higher', note: 'Direction Giving (DG) accuracy (%, Table 3).' },
  },
  stats: {
    inferenceTime: { name: 'Inference Time', unit: 'seconds', better: 'lower', note: 'Average per-sample inference time in seconds (Table 3, lower is better).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findTable(html, /Table\s+3\s*:.*Human and model evaluation results/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      if (r.length < 14) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^(Model|Random|Human|MLLMs|MLLM Enhancement|Difference|Qwen2\.5-VL-7B$)/i.test(raw)) {
        // Keep the actual Qwen2.5-VL-7B model rows (whose projection is ERP/CMP and scores do not start with +)
        if (raw !== 'Qwen2.5-VL-7B' || /^\+/.test(cleanText(r[2] || ''))) continue;
      }
      const proj = cleanText(r[1] || '').toLowerCase();
      if (!/^(erp|cmp|hybrid)$/.test(proj)) continue;
      const overall = num(r[12]);
      if (overall == null) continue;
      const metrics: Record<string, number> = {};
      const fp = num(r[4]); if (fp != null) metrics.fpAvg = fp;
      const pp = num(r[7]); if (pp != null) metrics.ppAvg = pp;
      const sr = num(r[10]); if (sr != null) metrics.srAvg = sr;
      const dg = num(r[11]); if (dg != null) metrics.dg = dg;
      const inf = num(r[13]); if (inf != null) metrics.inferenceTime = inf;
      const nm = normModel(raw);
      entries.push({
        model: nm.model,
        ...(nm.harness ? { harness: nm.harness } : {}),
        setting: proj,
        score: overall,
        metrics,
      });
    }
    return entries;
  },
};

export default board;
