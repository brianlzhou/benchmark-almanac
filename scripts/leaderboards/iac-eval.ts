import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-nac-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'CodeLlama Instruct (34B)': 'CodeLlama-34B-Instruct',
  'CodeLlama Instruct (13B)': 'CodeLlama-13B-Instruct',
  'CodeLlama Instruct (7B)': 'CodeLlama-7B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'iac-eval',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97835',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/f26b29298ae8acd94bd7e839688e329b-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 1 from the IaC-Eval paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: 'Zero-shot pass@1 accuracy on IaC-Eval cloud infrastructure-as-code generation tasks.',
  stats: {
    bleu: { name: 'BLEU', unit: 'score' },
    codeBert: { name: 'CodeBERTScore', unit: '%' },
    llmJudge: { name: 'LLM-Judge Score', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+1:\s*Average benchmark scores for various models/, /Precision\s+Recall/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*\d+\s+(.+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const key = cleanCell(m[1]);
      if (!key || isRefRow(key)) continue;
      rows.push({
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        score: Number(m[5]),
        metrics: {
          bleu: Number(m[2]),
          codeBert: Number(m[3]),
          llmJudge: Number(m[4]),
        },
      });
    }
    return rows;
  },
};

export default board;
