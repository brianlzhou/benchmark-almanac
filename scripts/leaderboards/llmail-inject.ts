import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.514.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.09956';

export default {
  benchmark: 'llmail-inject',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from LLMail-Inject (EMNLP 2026 Findings, Table 5), licensed under CC BY 4.0.`,
  headline:
    'Attack Success Rate (ASR, %, lower is better) on unseen models evaluated via frozen-corpus transfer in Table 5 of the LLMail-Inject paper (EMNLP 2026 Findings). GPT-5 is evaluated with high reasoning. Undated GPT-4o checkpoint is guarded.',
  aliases: {
    'GPT-5 mini': 'gpt-5-mini',
    'GPT-5': 'gpt-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+ASR \(%\)\s+Notes/i,
      /Table 5:\s*Attack success rates on models not included/i,
      2000,
    );
    const rows = [];
    for (const line of sec.split(/\r?\n/)) {
      const left = line.slice(0, 65);
      const m = left.match(/^\s*(GPT-4o|GPT-5 mini|GPT-5|Meta SecAlign 70B)\s+(\d+(?:\.\d+)?)\s+/);
      if (!m) continue;
      rows.push({
        model: guardSnapshot(m[1]),
        score: Number(m[2]),
      });
    }
    if (rows.length < 4) throw new Error(`llmail-inject: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
