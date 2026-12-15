import { pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.emnlp-main.16.pdf';
const PAPER_URL = 'https://aclanthology.org/2023.emnlp-main.16/';

export default {
  benchmark: 'gptaraeval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from GPTAraEval (EMNLP 2023, Table 1), licensed under CC BY 4.0.',
  parts: {
    zeroShot: { name: '0-Shot ORCAScore', group: 'Shot', unit: '%', better: 'higher' },
    threeShot: { name: '3-Shot ORCAScore', group: 'Shot', unit: '%', better: 'higher' },
    fiveShot: { name: '5-Shot ORCAScore', group: 'Shot', unit: '%', better: 'higher' },
  },
  headline:
    'Overall Arabic NLU Macro-F1 (ORCAScore, %) across 20 tasks in Table 1 of the GPTAraEval paper (EMNLP 2023), using 10-shot in-context performance as the headline for LLMs (0-shot, 3-shot, and 5-shot in parts) alongside the supervised MARBERTV2 200-sample reference baseline. Footnotes 5 and 6 specify gpt-3.5-turbo from March 1, 2023 and bigscience/BLOOMZ-7b1.',
  aliases: {
    'ChatGPT (gpt-3.5-turbo-0301)': 'gpt-3-5-turbo-mar-2023',
    'BLOOMZ-7B1': 'bloomz-7b1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /BLOOMZ\s*\(N-shot\)\s+ChatGPT\s*\(N-shot\)/i,
      /Table 1:\s*NLU Results/i,
      6000,
    );
    const m = sec.match(/ORCAScore\s+((?:\d+\.\d+\s+){9}\d+\.\d+)/);
    if (!m) throw new Error('gptaraeval: ORCAScore row not found in Table 1');
    const nums = m[1].trim().split(/\s+/).map(Number);
    if (nums.length !== 10) throw new Error(`gptaraeval: expected 10 ORCAScore numbers, got ${nums.length}`);
    const [b0, b3, b5, b10, c0, c3, c5, c10, m200] = nums;
    return [
      {
        model: 'ChatGPT (gpt-3.5-turbo-0301)',
        score: c10,
        metrics: { zeroShot: c0, threeShot: c3, fiveShot: c5 },
      },
      {
        model: 'BLOOMZ-7B1',
        score: b10,
        metrics: { zeroShot: b0, threeShot: b3, fiveShot: b5 },
      },
      {
        model: 'MARBERTV2+Supervised',
        score: m200,
      },
    ];
  },
} satisfies Leaderboard;
