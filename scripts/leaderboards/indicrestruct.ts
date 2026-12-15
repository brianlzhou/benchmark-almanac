import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2317.pdf';

const MODELS = [
  'Gemma-2-9B-it',
  'Gemma-2-27B',
  'GPT-OSS-20B',
  'Llama-3.1-8B-Instruct',
  'Param-2-17B-A2.4B',
  'Qwen3-30B-A3B',
];

function extractSixMeans(line: string): number[] {
  const nums: number[] = [];
  for (const m of line.matchAll(/(\d+\.\d+)\s*±/g)) nums.push(Number(m[1]));
  return nums;
}

function extractSixPlain(line: string): number[] {
  const nums: number[] = [];
  for (const m of line.matchAll(/\b(\d+\.\d{2})\b/g)) nums.push(Number(m[1]));
  return nums;
}

const board: Leaderboard = {
  benchmark: 'indicrestruct',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2317/',
  feed: FEED,
  terms: 'Table 2 from the IndicRestruct Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean zero-shot chain-of-thought accuracy (%) on structurally reordered GSM8K math problems averaged across Hindi and Malayalam (Table 2), with original unperturbed accuracies in stats.',
  parts: {
    hindiReordered: { name: 'Hindi Reordered (Zero-shot CoT)', unit: '%' },
    malayalamReordered: { name: 'Malayalam Reordered (Zero-shot CoT)', unit: '%' },
  },
  stats: {
    hindiOriginal: { name: 'Hindi Original (Zero-shot CoT)', unit: '%' },
    malayalamOriginal: { name: 'Malayalam Original (Zero-shot CoT)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const clean = text.replace(/\u00ad/g, '-');
    const sec = sliceBetween(clean, /Prompt\s+Setting\s+Gemma-2-9B-it/, /Table 2:\s*Accuracy/, 6000);
    const lines = sec.split(/\r?\n/);
    const origRows: number[][] = [];
    const reordRows: number[][] = [];
    for (const line of lines) {
      if (/\bOriginal\b/.test(line)) {
        const vals = extractSixPlain(line);
        if (vals.length === 6) origRows.push(vals);
      } else if (/\bReordered\b/.test(line)) {
        const vals = extractSixMeans(line);
        if (vals.length === 6) reordRows.push(vals);
      }
    }
    // Zero-shot CoT is row index 0 (Hindi) and index 4 (Malayalam)
    if (origRows.length < 8 || reordRows.length < 8) {
      throw new Error('IndicRestruct Table 2 parse incomplete: ' + origRows.length + '/' + reordRows.length);
    }
    const hiOrig = origRows[0];
    const hiReord = reordRows[0];
    const mlOrig = origRows[4];
    const mlReord = reordRows[4];
    return MODELS.map((m, i) => ({
      model: guardSnapshot(m),
      score: round((hiReord[i] + mlReord[i]) / 2, 2),
      metrics: {
        hindiReordered: hiReord[i],
        malayalamReordered: mlReord[i],
        hindiOriginal: hiOrig[i],
        malayalamOriginal: mlOrig[i],
      },
    }));
  },
};

export default board;
