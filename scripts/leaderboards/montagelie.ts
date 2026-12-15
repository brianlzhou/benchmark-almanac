import { pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.558.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.558/';

export default {
  benchmark: 'montagelie',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from MontageLie (ACL Anthology 2025.emnlp-main.558, Tables 3 and 4), licensed under CC BY 4.0.',
  headline:
    'Average AUC-ROC (%) across four difficulty levels (Easy, Medium, Hard, Extreme) from Tables 3 and 4 of the MontageLie paper. Sections 4.1 and 5.2 specify gpt-4o-mini-2024-07-18 for both direct evaluation and the FactScore and DoveScore frameworks (marked as system harnesses). Published at EMNLP 2025 (submitted May 2025), so Qwen-3 models correspond to the April 2025 releases.',
  harnesses: 'system',
  notModels: /^ROUGE-(?:1|2|L)$/i,
  parts: {
    easy: { name: 'Easy', unit: '%', better: 'higher' },
    medium: { name: 'Medium', unit: '%', better: 'higher' },
    hard: { name: 'Hard', unit: '%', better: 'higher' },
    extreme: { name: 'Extreme', unit: '%', better: 'higher' },
  },
  aliases: {
    'qwen-3-1.7b': 'qwen3-1-7b',
    'qwen-3-4b': 'qwen3-4b',
    'qwen-3-8b': 'qwen3-8b',
    'qwen-3-14b': 'qwen3-14b',
    'qwen-3-32b': 'qwen3-32b',
    'llama-3.2-instruct-1b': 'llama-3-2-1b',
    'llama-3.2-instruct-3b': 'llama-3-2-3b',
    'llama-3.1-instruct-8b': 'llama-3-1-8b',
    'llama-3.3-instruct-70b': 'llama-3-3-70b-instruct',
    'gpt-4o-mini': 'gpt-4o-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(
      text,
      /Evaluator\s+Easy\s+Medium\s+Hard\s+Extreme\s+AVG/i,
      /Table 3:\s*AUC-ROC Performance of existing evaluators/i,
      3500,
    );
    const rows: LeaderboardRow[] = [];

    for (const line of sec3.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Coarse-Grained|Fine-Grained)\s+)?([A-Za-z0-9][A-Za-z0-9._\-\s()]{2,35}?)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      const easy = Number(m[2]);
      const medium = Number(m[3]);
      const hard = Number(m[4]);
      const extreme = Number(m[5]);
      const avg = Number(m[6]);
      if (/^FactScore\s*\(gpt-4o-mini\)$/i.test(rawName)) {
        rows.push({
          model: 'gpt-4o-mini',
          harness: 'FactScore',
          score: avg,
          metrics: { easy, medium, hard, extreme },
        });
      } else {
        rows.push({
          model: rawName,
          score: avg,
          metrics: { easy, medium, hard, extreme },
        });
      }
    }

    // Table 4: DoveScore (using gpt-4o-mini-2024-07-18 per Section 5.2)
    const sec4 = sliceBetween(
      text,
      /Figure 4:\s*Score Distribution Comparison/i,
      /Table 4:\s*ROC-AUC of/i,
      3000,
    );
    const doveMatch = sec4.match(
      /DoveScore[\s\S]{0,120}?(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})/,
    );
    if (doveMatch) {
      rows.push({
        model: 'gpt-4o-mini',
        harness: 'DoveScore',
        score: Number(doveMatch[5]),
        metrics: {
          easy: Number(doveMatch[1]),
          medium: Number(doveMatch[2]),
          hard: Number(doveMatch[3]),
          extreme: Number(doveMatch[4]),
        },
      });
    }

    if (rows.length !== 18) {
      throw new Error(`montagelie: expected 18 rows (17 Table 3 + 1 DoveScore), got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
