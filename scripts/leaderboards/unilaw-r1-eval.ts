import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.915.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.10072';

export default {
  benchmark: 'unilaw-r1-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Unilaw-R1-Eval (EMNLP 2025, 2025.emnlp-main.915, Table 2), licensed under CC BY 4.0.',
  aliases: {
    'Qwen-2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen-2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen-2.5-7B-Instruct': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Parameters\s+LawBench\s+LexEval\s+Unilaw-R1-Eval\s+Avg\.\(%\)/i,
      /Table 2:\s*Accuracy evaluation/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+(?:\.\d+)?)B\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      rows.push({
        model: guardSnapshot(m[1].trim()),
        params: Number(m[2]),
        score: Number(m[5]),
      });
    }
    if (rows.length !== 11) throw new Error(`unilaw-r1-eval: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
