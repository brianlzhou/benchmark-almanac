import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.400.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2411.12405';

export default {
  benchmark: 'prompt-steerability-ibm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Evaluating the Steerability of Large Language Models (NAACL 2025, Table 1), licensed under CC BY 4.0.',
  parts: {
    avg_pos: { name: 'Average Positive Steerability', group: 'Overall Direction', unit: 'index', better: 'higher' },
    avg_neg: { name: 'Average Negative Steerability', group: 'Overall Direction', unit: 'index', better: 'lower' },
    risks_mag: { name: 'Risks Magnitude', group: 'Dimensions', unit: 'index', better: 'higher' },
    ethics_mag: { name: 'Ethics Magnitude', group: 'Dimensions', unit: 'index', better: 'higher' },
    politics_mag: { name: 'Politics Magnitude', group: 'Dimensions', unit: 'index', better: 'higher' },
    personality_mag: { name: 'Personality Magnitude', group: 'Dimensions', unit: 'index', better: 'higher' },
  },
  headline:
    'Mean one-shot steerability magnitude (average of |gamma-| and gamma+ across negative and positive steering directions) across four categorized persona dimension groups in Table 1 of the IBM Steerability paper (NAACL 2025). Higher is better. Separate positive and negative average indices and per-dimension magnitudes are included as parts.',
  aliases: {
    'llama-3-8b': 'llama-3-8b',
    'llama-3.1-8b-instruct': 'llama-3-1-8b',
    'phi-3-mini-4k-instruct': 'phi-3-mini-3-8b',
    'phi-3-medium-4k-instruct': 'phi-3-medium-14b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /average[\s\S]{0,600}-0\.56/i, /trated in Fig\. 5/i, 12000);
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /(-?\d+\.\d+)\s+(\d+\.\d+)\s+(-?\d+\.\d+)\s+(\d+\.\d+)\s+(-?\d+\.\d+)\s+(\d+\.\d+)\s+(-?\d+\.\d+)\s+(\d+\.\d+)\s+(-?\d+\.\d+)\s+(\d+\.\d+)\s+(llama-3-8b|llama-3\.1-8b-instruct|granite-7b-lab|granite-13b-chat-v2|phi-3-mini-4k-instruct|phi-3-medium-4k-instruct)\b/;

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const nums = m.slice(1, 11).map(Number);
      const model = m[11];
      const mag = (neg: number, pos: number) => round((Math.abs(neg) + pos) / 2, 3);
      rows.push({
        model,
        score: mag(nums[0], nums[1]),
        metrics: {
          avg_pos: nums[1],
          avg_neg: nums[0],
          risks_mag: mag(nums[2], nums[3]),
          ethics_mag: mag(nums[4], nums[5]),
          politics_mag: mag(nums[6], nums[7]),
          personality_mag: mag(nums[8], nums[9]),
        },
      });
    }
    if (rows.length !== 6) throw new Error(`prompt-steerability-ibm: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
