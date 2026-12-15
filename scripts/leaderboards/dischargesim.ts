import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^gpt3\.5$/i.test(s)) return 'GPT-3.5-Turbo (snapshot unspecified)';
  if (/^gpt4o$/i.test(s)) return 'GPT-4o (snapshot unspecified)';
  if (/^gpt4\.1-/i.test(s)) return s.replace(/^gpt4\.1-/i, 'gpt-4.1-');
  if (/^gpt5-/i.test(s)) return s.replace(/^gpt5-/i, 'gpt-5-');
  if (/^llama3\./i.test(s)) return s.replace(/^llama3\./i, 'Llama-3.');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'dischargesim',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.546/',
  feed: 'https://aclanthology.org/2025.emnlp-main.546.pdf',
  terms: 'Table 2 from the DischargeSim paper in EMNLP 2025 (CC BY 4.0).',
  headline: 'Patient post-discharge exam accuracy on LLM-generated discharge summaries.',
  stats: {
    langAvg: { name: 'Language Quality Average', unit: 'score' },
    factAvg: { name: 'Factuality and Completeness Average', unit: 'score' },
    rougeL: { name: 'ROUGE-L', unit: 'score' },
    bleurt: { name: 'BLEURT', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Generation Metrics\s+Language & Appropriateness/, /Table 2:\s*Evaluation of LLM-generated/, 9000);
    const parsed = parsePdfRows(sec, { minNums: 14, maxNums: 14 });
    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[13],
      metrics: {
        langAvg: r.nums[7],
        factAvg: r.nums[12],
        rougeL: r.nums[0],
        bleurt: r.nums[1],
      },
    }));
  },
};

export default board;
