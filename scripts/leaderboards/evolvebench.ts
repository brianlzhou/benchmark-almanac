import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.788.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.788/';

export default {
  benchmark: 'evolvebench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from EvolveBench (ACL 2025, Table 2), licensed under CC BY 4.0.`,
  parts: {
    cognition: { name: 'Cognition', unit: '%', better: 'higher' },
    awareness: { name: 'Awareness', unit: '%', better: 'higher' },
    trustworthiness: { name: 'Trustworthiness', unit: '%', better: 'higher' },
    understanding: { name: 'Understanding', unit: '%', better: 'higher' },
    reasoning: { name: 'Reasoning', unit: '%', better: 'higher' },
  },
  headline:
    'Average Exact Match (%) across all five temporal awareness dimensions (Cognition, Awareness, Trustworthiness, Understanding, and Reasoning) from Table 2 of the EvolveBench paper (ACL 2025). Undated GPT-4o and GPT-3.5-turbo checkpoints are guarded.',
  aliases: {
    'Llama2-7B': 'llama-2-chat-7b',
    'Llama2-13B': 'llama-2-chat-13b',
    'Llama2-70B': 'llama-2-chat-70b',
    'Llama3-8B': 'llama-3-8b',
    'Llama3-70B': 'llama-3-70b',
    'Llama3.1-8B': 'llama-3-1-8b',
    'Llama3.1-70B': 'llama-3-1-70b-instruct',
    'Llama3.3-70B': 'llama-3-3-70b-instruct',
    'Qwen2-7B': 'qwen2-7b-instruct',
    'Qwen2-72B': 'qwen2-72b',
    'Qwen2.5-7B': 'qwen2-5-7b',
    'Qwen2.5-72B': 'qwen2-5-72b',
    'Phi-4': 'phi-4',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Cognition\s+Awareness\s+Trustworthiness\s+Understanding\s+Reasoning/i,
      /Table 2:\s*Evaluation results of the recent widely used LLMs/i,
      4000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 11,
      maxNums: 11,
      skipRe: /^(?:Models|Model size|Proprietary|T\.S\.)/i,
    });
    const rows = parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[10],
      metrics: {
        cognition: round((r.nums[0] + r.nums[1]) / 2, 2),
        awareness: round((r.nums[2] + r.nums[3]) / 2, 2),
        trustworthiness: round((r.nums[4] + r.nums[5]) / 2, 2),
        understanding: round((r.nums[6] + r.nums[7]) / 2, 2),
        reasoning: round((r.nums[8] + r.nums[9]) / 2, 2),
      },
    }));
    if (rows.length < 15) throw new Error(`evolvebench: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
