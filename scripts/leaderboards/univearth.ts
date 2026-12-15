import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.124.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2504.12110';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^DeepSeek-Reasoner$/i.test(s)) return 'DeepSeek-Reasoner (snapshot unspecified)';
  if (/^DeepSeek-Chat$/i.test(s)) return 'DeepSeek-Chat (snapshot unspecified)';
  return guardSnapshot(s);
}

export default {
  benchmark: 'univearth',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from UnivEARTH (ACL Anthology 2026.findings-acl.124, Table 3), licensed under CC BY 4.0.',
  headline:
    'Zero-shot Python Google Earth Engine execution correctness (%) across all 408 UnivEARTH questions from Table 3, with wrong-answer and execution-failure taxonomy rates reported as stats. Undated Gemini 2.5 Pro/Flash, Kimi-k2, DeepSeek-Reasoner, and DeepSeek-Chat API snapshots are guarded.',
  aliases: {
    'Claude-4.5-Sonnet': 'claude-sonnet-4-5',
    'Claude-4.5-Haiku': 'claude-haiku-4-5',
    'GPT-5': 'gpt-5',
  },
  stats: {
    wrongAnswer: {
      name: 'Wrong Answer Rate',
      unit: '%',
      better: 'lower',
      note: 'Percentage of questions where generated code executed without errors but yielded the wrong answer (Table 3).',
    },
    emptyCollection: {
      name: 'Empty Collection Failure (C1)',
      unit: '%',
      better: 'lower',
      note: 'Percentage of runs failing due to empty satellite image collections for the queried date or location (Table 3).',
    },
    noValidPixels: {
      name: 'No Valid Pixels Failure (C2)',
      unit: '%',
      better: 'lower',
      note: 'Percentage of runs failing because no valid pixels remained after preprocessing such as cloud masking (Table 3).',
    },
    calcFailure: {
      name: 'Calculation Failure (C3)',
      unit: '%',
      better: 'lower',
      note: 'Percentage of runs yielding None, NaN, or invalid computed values (Table 3).',
    },
    syntaxError: {
      name: 'Code and Syntax Error (D)',
      unit: '%',
      better: 'lower',
      note: 'Percentage of runs failing due to syntax errors, invalid GEE methods, or hallucinated band and collection names (Table 3).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 3:\s*Performance Comparison of Code LLMs on Earth Engine Tasks/i,
      /Table 4:\s*Comparison of hallucinated/i,
      3000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 6,
      maxNums: 6,
      skipRe: /^(?:Model|Execution)/i,
    });

    if (parsed.length !== 8) {
      throw new Error(`univearth: expected 8 model rows in Table 3, got ${parsed.length}`);
    }

    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[0],
      metrics: {
        wrongAnswer: r.nums[1],
        emptyCollection: r.nums[2],
        noValidPixels: r.nums[3],
        calcFailure: r.nums[4],
        syntaxError: r.nums[5],
      },
    }));
  },
} satisfies Leaderboard;
