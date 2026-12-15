import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.eacl-industry.8.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2512.05954';

export default {
  benchmark: 'sympybench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from SymPyBench (ACL Anthology 2026.eacl-industry.8, Table 4), licensed under CC BY 4.0.',
  stats: {
    partial_accuracy: {
      name: 'Partial Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Fraction of structured subproblems answered correctly.',
    },
    consistency: {
      name: 'Consistency Score',
      unit: '%',
      better: 'higher',
      note: 'Share of problem groups solved correctly across all perturbed variants.',
    },
    complete_failure: {
      name: 'Complete Failure Rate',
      unit: '%',
      better: 'lower',
      note: 'Share of problem groups where all variants are answered incorrectly.',
    },
    confusion_rate: {
      name: 'Confusion Rate',
      unit: '%',
      better: 'lower',
      note: 'Share of problem groups with around 40% to 60% accuracy across variants.',
    },
  },
  headline:
    'Exact Match Accuracy (%) across all problems in Table 4 of the SymPyBench paper (ACL Anthology 2026.eacl-industry.8), alongside Partial Accuracy, Consistency Score, Complete Failure Rate, and Confusion Rate. Undated GPT-4-Turbo and Gemini 2.0 Flash checkpoints are guarded.',
  aliases: {
    'Anthropic Sonnet-3.7': 'claude-3-7-sonnet',
    'Llama4-maverick-17b-128e-instruct': 'llama-4-maverick',
    'Llama4-scout-17b-16e-instruct': 'llama-4-scout',
    'Llama3.1-405b-instruct': 'llama-3-1-405b',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Partial Accuracy.*Exact Match Accuracy/i,
      /Table 4:\s*Performance Metrics across LLMs on SymPyBench/i,
      4000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 5,
      maxNums: 5,
      skipRe: /^(?:Model|Partial|Table)/i,
    });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [partial, exact, consistency, failure, confusion] = r.nums;
      const rawName = /^OpenAI\s+GPT\s*\(gpt-4-turbo\)$/i.test(r.label) ? 'gpt-4-turbo' : r.label;
      return {
        model: guardSnapshot(rawName),
        score: exact,
        metrics: {
          partial_accuracy: partial,
          consistency,
          complete_failure: failure,
          confusion_rate: confusion,
        },
      };
    });
    if (rows.length < 9) throw new Error(`sympybench: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
