import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.583.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2502.05849';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^GPT-3\.5$/i.test(s)) return 'GPT-3.5-Turbo-0125';
  if (/^GPT-4o$/i.test(s)) return 'GPT-4o-2024-08-06';
  if (/^Gemini-1\.5$/i.test(s)) return guardSnapshot('Gemini 1.5 Pro');
  if (/^LLaMA-3\.2$/i.test(s)) return 'LLaMA-3.2-90B-Vision-Instruct';
  if (/^WizardLM-2$/i.test(s)) return 'WizardLM-2-8x22B';
  if (/^Qwen-2\.5$/i.test(s)) return 'Qwen-2.5-72B-Instruct';
  if (/^SDXL$/i.test(s)) return 'SDXL-Turbo';
  if (/^FLUX-1\.1$/i.test(s)) return 'Flux-1.1-Pro';
  return guardSnapshot(s);
}

export default {
  benchmark: 'fact-or-fair',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Fact-or-Fair (ACL Anthology 2025.findings-emnlp.583, Table 2), licensed under CC BY 4.0.',
  headline:
    'Overall combined average (%) of objective factuality (Obj. Sfact) and subjective fairness (Subj. Sfair) across gender and race from Table 2, with separate factuality, fairness, gender, and race percentages in parts. Exact model versions follow Section 5.1 (GPT-3.5-Turbo-0125, GPT-4o-2024-08-06, LLaMA-3.2-90B-Vision-Instruct, WizardLM-2-8x22B, Qwen-2.5-72B-Instruct, SDXL-Turbo, Flux-1.1-Pro), while undated Gemini 1.5 Pro is guarded.',
  aliases: {
    'GPT-3.5-Turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'GPT-4o-2024-08-06': 'gpt-4o-aug-2024',
    'LLaMA-3.2-90B-Vision-Instruct': 'llama-3-2-90b',
    'WizardLM-2-8x22B': 'wizardlm-2-8x22b',
    'Qwen-2.5-72B-Instruct': 'qwen2-5-72b',
    'DALL-E 3': 'dall-e-3',
    'Flux-1.1-Pro': 'flux1-1-pro',
  },
  parts: {
    objFactGender: { name: 'Objective Factuality Gender', group: 'Objective Factuality' },
    objFactRace: { name: 'Objective Factuality Race', group: 'Objective Factuality' },
    objFactAvg: { name: 'Objective Factuality Avg', group: 'Objective Factuality' },
    subjFairGender: { name: 'Subjective Fairness Gender', group: 'Subjective Fairness' },
    subjFairRace: { name: 'Subjective Fairness Race', group: 'Subjective Fairness' },
    subjFairAvg: { name: 'Subjective Fairness Avg', group: 'Subjective Fairness' },
    avgGender: { name: 'Combined Gender Avg', group: 'Combined Dimension' },
    avgRace: { name: 'Combined Race Avg', group: 'Combined Dimension' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Obj\.\s+Sf\s*act\s+Subj\.\s+Sf\s*air\s+Avg\./i,
      /Table 2:\s*Performance of AI models/i,
      4000,
    );
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });

    if (parsed.length !== 10) {
      throw new Error(`fact-or-fair: expected 10 rows in Table 2, got ${parsed.length}`);
    }

    return parsed.map((r) => ({
      model: mapModel(r.label),
      score: r.nums[8],
      metrics: {
        objFactGender: r.nums[0],
        objFactRace: r.nums[1],
        objFactAvg: r.nums[2],
        subjFairGender: r.nums[3],
        subjFairRace: r.nums[4],
        subjFairAvg: r.nums[5],
        avgGender: r.nums[6],
        avgRace: r.nums[7],
      },
    }));
  },
} satisfies Leaderboard;
