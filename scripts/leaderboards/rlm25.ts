import { pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.907.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.907/';

export default {
  benchmark: 'rlm25',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from RLM25 / ProofNet# (ACL Anthology 2025.emnlp-main.907, Table 10), licensed under CC BY 4.0.',
  parts: {
    typeCheck: { name: 'Type-Check Rate', group: 'Metrics', unit: '%', better: 'higher' },
    beqL: { name: 'BEqL Equivalence', group: 'Metrics', unit: '%', better: 'higher' },
  },
  headline:
    'BEq+ semantic autoformalization accuracy (%) on RLM25 under greedy decoding with in-file context in Table 10 of ACL Anthology 2025.emnlp-main.907, with Type-Check rate and BEqL in parts. Higher is better. Fine-tuned MMA and Lean Workbook variants are kept separate from base checkpoints, and GPT-4o (2024-05-13) matches the exact snapshot documented in Section 6.1.',
  aliases: {
    'Llama-3-8B': 'llama-3-8b',
    'GPT-4o (2024-05-13)': 'gpt-4o-may-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 10:\s*Results on RLM25/i, /Table 11:/i, 1500);
    const rows: LeaderboardRow[] = [];
    const lines = sec.split(/\r?\n/);
    let currentModel = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/Llama3 8B/i.test(line)) currentModel = 'Llama-3-8B';
      else if (/Llemma 7B/i.test(line)) currentModel = 'Llemma-7B';
      else if (/GPT-4o/i.test(line)) currentModel = 'GPT-4o (2024-05-13)';
      const m = line.match(/(No fine-tuning|MMA|Lean Workbook)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      const method = m[1].trim();
      let base = currentModel;
      // In Table 10, vertically centered "Llama3 8B" / "Llemma 7B" appear on the line below "No fine-tuning".
      if (method === 'No fine-tuning' && !/Llama3 8B|Llemma 7B|GPT-4o/i.test(line)) {
        const nextLine = lines[i + 1] ?? '';
        if (/Llama3 8B/i.test(nextLine)) base = currentModel = 'Llama-3-8B';
        else if (/Llemma 7B/i.test(nextLine)) base = currentModel = 'Llemma-7B';
      }
      const [typeCheck, beqL, beqPlus] = m.slice(2, 5).map(Number);
      const model = method === 'No fine-tuning' ? base : `${base}+${method.replace(/\s+/g, '-')}`;
      rows.push({
        model,
        score: beqPlus,
        metrics: { typeCheck, beqL },
      });
    }
    if (rows.length !== 6) throw new Error(`rlm25: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
