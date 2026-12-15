import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.1347.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2512.22673';

export default {
  benchmark: 'travelbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from TravelBench (ACL 2026, Tables 2 and 10), licensed under CC BY 4.0.`,
  parts: {
    multi_turn: { name: 'Multi-turn (Penalized)', unit: '%', better: 'higher' },
    single_turn: { name: 'Single-turn (Penalized)', unit: '%', better: 'higher' },
    unsolvable: { name: 'Unsolvable Acc.', unit: '%', better: 'higher' },
  },
  headline:
    'Overall Score (%) from Table 2 (main models) and Table 10 (additional open-source baselines) of the TravelBench paper (ACL 2026), averaging Multi-turn penalized score, Single-turn penalized score, and Unsolvable accuracy across three trials. Qwen3-235B/30B/4B Instruct and Thinking splits correspond to the July 2025 (-2507) releases per Section 3.1 and Appendix D.1. Undated DeepSeek-R1 and Qwen-Plus checkpoints are guarded.',
  aliases: {
    'Kimi-K2-Th': 'kimi-k2-thinking',
    'Qwen3-235B-Th': 'qwen3-235b-a22b-thinking-jul-2025',
    'Qwen3-235B-It': 'qwen3-235b-a22b-instruct-jul-2025',
    'Qwen3-30B-Th': 'qwen3-30b-a3b-thinking-jul-2025',
    'Qwen3-30B-It': 'qwen3-30b-a3b-instruct-jul-2025',
    'Qwen3-4B-Th': 'qwen3-4b-thinking-2507',
    'Qwen3-4B-It': 'qwen3-4b-instruct-2507',
    'Gemma3-12B-It': 'gemma-3-12b',
    'Gemma3-27B-It': 'gemma-3-27b',
    'Llama3.2-3B-It': 'llama-3-2-3b',
    'Llama3.3-70B-It': 'llama-3-3-70b-instruct',
    'Ministral3-14B-It': 'ministral-3-14b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(text, /Table 2:\s*Main results on TravelBench/i, /5\.2\s+Evaluation Details/i, 4000);
    const rows2 = parsePdfRows(sec2, {
      minNums: 8,
      maxNums: 8,
      skipRe: /^(?:Frontier|Lightweight|Model|Raw|Multi-turn)/i,
    });
    const sec10 = sliceBetween(text, /Table 10:\s*Additional open-source model results on TravelBench/i, /low schema-level/i, 3000);
    const rows10 = parsePdfRows(sec10, {
      minNums: 6,
      maxNums: 6,
      skipRe: /^(?:Model|Error|Multi-turn)/i,
    });
    const mapModel = (lbl: string) =>
      /^Ministral3-14B-Th$/i.test(lbl) ? 'Ministral-3-14B-Reasoning' : guardSnapshot(lbl);
    const rows = [
      ...rows2.map((r) => ({
        model: mapModel(r.label),
        score: r.nums[7],
        metrics: {
          multi_turn: r.nums[2],
          single_turn: r.nums[5],
          unsolvable: r.nums[6],
        },
      })),
      ...rows10.map((r) => ({
        model: mapModel(r.label),
        score: r.nums[5],
        metrics: {
          multi_turn: r.nums[1],
          single_turn: r.nums[3],
          unsolvable: r.nums[4],
        },
      })),
    ];
    if (rows.length < 18) throw new Error(`travelbench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
