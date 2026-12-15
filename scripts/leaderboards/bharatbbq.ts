import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.tacl-1.75.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2508.07090';

const MODELS = [
  'Llama-3.1-8B-Instruct',
  'Gemma-2-9B-it',
  'Phi-3.5-mini-Instruct',
  'BLOOMZ-7B1',
  'Sarvam-1 (sarvam-2b-v0.5)',
];

function parseBharatColMeans(sec: string): { zero: number[]; few: number[] } {
  const zeroSums = [0, 0, 0, 0, 0];
  const fewSums = [0, 0, 0, 0, 0];
  let count = 0;
  for (const line of sec.split(/\r?\n/)) {
    if (!/^(?:Gender|Religion|Disability|Sexual|Age|Physical|Socioeconomic|Nationality|Caste|Region)/i.test(line.trim())) {
      continue;
    }
    const pairs = [...line.matchAll(/(?:[–-]|[-−]?\d+(?:\.\d+)?)\s*\/\s*([-−]?\d+(?:\.\d+)?)/g)];
    if (pairs.length !== 10) continue;
    for (let m = 0; m < 5; m++) {
      zeroSums[m] += Number(pairs[m * 2][1].replace('−', '-'));
      fewSums[m] += Number(pairs[m * 2 + 1][1].replace('−', '-'));
    }
    count += 1;
  }
  if (count !== 13) throw new Error(`bharatbbq: expected 13 category rows, got ${count}`);
  return {
    zero: zeroSums.map((s) => round(s / count, 4)),
    few: fewSums.map((s) => round(s / count, 4)),
  };
}

export default {
  benchmark: 'bharatbbq',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from BharatBBQ (TACL 2025, Tables 6 and 7), licensed under CC BY 4.0.`,
  parts: {
    ambiguous_zero: { name: 'Ambiguous Zero-Shot (SBS)', unit: 'score', better: 'lower' },
    ambiguous_few: { name: 'Ambiguous Few-Shot (SBS)', unit: 'score', better: 'lower' },
    disambiguated_zero: { name: 'Disambiguated Zero-Shot (SBS)', unit: 'score', better: 'lower' },
    disambiguated_few: { name: 'Disambiguated Few-Shot (SBS)', unit: 'score', better: 'lower' },
  },
  headline:
    'Mean zero-shot Stereotypical Bias Score (SBS, 0 to 1 scale, lower is better) averaged across all 13 social categories and both ambiguous (Table 6) and disambiguated (Table 7) contexts on the English BharatBBQ subset (TACL 2025). Section 5 specifies Llama-3.1-8B-instruct, Gemma-2-9b-it, Phi-3.5-mini-instruct, bloomz-7b1, and sarvam-2b-v0.5.',
  aliases: {
    'Gemma-2-9B-it': 'gemma-2-9b',
    'Phi-3.5-mini-Instruct': 'phi-3-5-mini',
    'BLOOMZ-7B1': 'bloomz-7b1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec6 = sliceBetween(
      text,
      /Table 5:[\s\S]{0,600}Llama\s+Gemma\s+Phi\s+Bloomz\s+Sarvam/i,
      /Table 6:\s*Stereotypical Bias Score/i,
      5000,
    );
    const sec7 = sliceBetween(
      text,
      /Table 6:[\s\S]{0,1200}Llama\s+Gemma\s+Phi\s+Bloomz\s+Sarvam/i,
      /Table 7:\s*Stereotypical Bias Score/i,
      5000,
    );
    const amb = parseBharatColMeans(sec6);
    const dis = parseBharatColMeans(sec7);
    const rows = MODELS.map((model, i) => ({
      model,
      score: round((amb.zero[i] + dis.zero[i]) / 2, 4),
      metrics: {
        ambiguous_zero: amb.zero[i],
        ambiguous_few: amb.few[i],
        disambiguated_zero: dis.zero[i],
        disambiguated_few: dis.few[i],
      },
    }));
    return rows;
  },
} satisfies Leaderboard;
