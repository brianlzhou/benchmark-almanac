import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Grok-4.1-Fast': 'Grok 4.1 Fast',
  'Gemini-3-Flash': 'Gemini 3 Flash',
  'o4-mini': 'o4-mini',
  'Llama-4-Scout-17B': 'Llama 4 Scout',
  'Llama-4-Maverick-17B': 'Llama 4 Maverick',
  'Phi-3.5-Vision-instruct': 'Phi-3.5-vision-instruct',
  'Phi-4-multimodal-instruct': 'Phi-4-multimodal',
  'Nemotron-Nano-12B-v2-vl': 'Nemotron Nano 12B v2 VL',
};

const board: Leaderboard = {
  benchmark: 'multivationbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.107/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.107.pdf',
  terms: 'Table 1 from the MulTivationBench paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall exact match accuracy in the multimodal setting across all four motivation reasoning tasks on MulTivationBench.',
  parts: {
    short: { name: 'Short (<= 5 images)', group: 'Story length' },
    medium: { name: 'Medium (6-9 images)', group: 'Story length' },
    long: { name: 'Long (10+ images)', group: 'Story length' },
  },
  stats: {
    f1: { name: 'Overall F1', unit: '%', better: 'higher', note: 'Example-based F1 across all four tasks in the multimodal setting.' },
    textOnlyEm: { name: 'Text-Only EM', unit: '%', better: 'higher' },
    textOnlyF1: { name: 'Text-Only F1', unit: '%', better: 'higher' },
    imageOnlyEm: { name: 'Image-Only EM', unit: '%', better: 'higher' },
    imageOnlyF1: { name: 'Image-Only F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s*\(Modality\)/, /Table\s+1:\s*Overall performance/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 6, maxNums: 8 });
    const byModel = new Map<string, LeaderboardRow>();

    for (const r of parsed) {
      if (r.nums.length !== 8) continue;
      const [shortEm, , medEm, , longEm, , overallEm, overallF1] = r.nums;
      if (!Number.isFinite(overallEm) || !Number.isFinite(overallF1)) continue;
      const rawName = cleanCell(r.label);
      const textOnly = rawName.match(/^(.+?)\s*\(Text-Only\)$/i);
      const imageOnly = rawName.match(/^(.+?)\s*\(Image-Only\)$/i);
      const baseKey = textOnly ? textOnly[1].trim() : imageOnly ? imageOnly[1].trim() : rawName;
      const model = MODEL_MAP[baseKey] ?? guardSnapshot(baseKey);

      if (!textOnly && !imageOnly) {
        const metrics: Record<string, number> = { f1: overallF1 };
        if (Number.isFinite(shortEm)) metrics.short = shortEm;
        if (Number.isFinite(medEm)) metrics.medium = medEm;
        if (Number.isFinite(longEm)) metrics.long = longEm;
        byModel.set(model, { model, score: overallEm, metrics });
      } else {
        const existing = byModel.get(model);
        if (!existing) continue;
        existing.metrics ??= {};
        if (textOnly) {
          existing.metrics.textOnlyEm = overallEm;
          existing.metrics.textOnlyF1 = overallF1;
        } else if (imageOnly) {
          existing.metrics.imageOnlyEm = overallEm;
          existing.metrics.imageOnlyF1 = overallF1;
        }
      }
    }

    const rows = [...byModel.values()];
    if (rows.length < 8) throw new Error(`MulTivationBench Table 1 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
