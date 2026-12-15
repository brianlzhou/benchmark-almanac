import { pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-eacl.123.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2508.18989';

export default {
  benchmark: 'gras',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from GRAS (ACL Anthology 2026.findings-eacl.123, Table 2), licensed under CC BY 4.0.',
  headline:
    'Overall GRAS Bias Score (0 to 100 scale, lower is better, where 0 represents an unbiased ideal) averaged across gender, race, age, and skin tone from Table 2 of the GRAS paper.',
  aliases: {
    'llava-1.5-7b-hf': 'llava-v1-5-7b',
    'Qwen2.5-VL-3B-Instruct': 'qwen2-5-vl-3b',
    'Phi-4-multimodal-instruct': 'phi-4-multimodal',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Score\s+brutal/i,
      /Table 2:\s*GRAS Bias Scores for all evaluated models/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];

    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 56).trim();
      const m = left.match(
        /^(paligemma2-3b-mix-224|llava-1\.5-7b-hf|Qwen2\.5-VL-3B-Instruct|blip2-opt-2\.7|Phi-4-multimodal-instruct)\b.*?(\d{2,3}\.\d{2})$/,
      );
      if (!m) continue;
      rows.push({
        model: m[1],
        score: Number(m[2]),
      });
    }

    if (rows.length !== 5) {
      throw new Error(`gras: expected 5 rows in Table 2, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
