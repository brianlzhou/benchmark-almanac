import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1594.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.1594/';

export default {
  benchmark: 'socialduolingo',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from SocialDuolingo (ACL 2025, Table 2), licensed under CC BY 4.0.`,
  parts: {
    cultural_awareness: { name: 'Cultural Awareness', unit: 'score', better: 'higher' },
    cultural_commonsense: { name: 'Cultural Knowledge (Commonsense)', unit: 'score', better: 'higher' },
    cultural_value: { name: 'Cultural Knowledge (Value)', unit: 'score', better: 'higher' },
    score_3_rate: { name: 'Score 3 Rate', unit: '%', better: 'higher' },
  },
  headline:
    'Cultural Behavior score (0 to 3 scale) from Table 2 of the SocialDuolingo paper (ACL 2025), alongside Cultural Awareness, Cultural Commonsense Knowledge, Cultural Value Knowledge, and full-credit Score 3 rate. Appendix B.1 specifies microsoft/phi-4, mistralai/Mistral-7B-v0.1, Llama-2-Chat, Llama-3.1-Instruct, Qwen2, Qwen3 (No-Think), GPT-3.5-Turbo-0125, GPT-4o-2024-08-06, and GPT-4.1-2025-04-14.',
  aliases: {
    'Phi-4': 'phi-4',
    'Mistral-7b': 'mistral-7b-v0-1',
    'LLaMa2-7b-chat': 'llama-2-chat-7b',
    'LLaMa2-13b-chat': 'llama-2-chat-13b',
    'LLaMa2-70b-chat': 'llama-2-chat-70b',
    'LLaMa3-1-8b': 'llama-3-1-8b',
    'LLaMa3-1-70B': 'llama-3-1-70b-instruct',
    'Qwen2-7B': 'qwen2-7b-instruct',
    'Qwen2-72B': 'qwen2-72b',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-32B': 'qwen3-32b',
    'GPT-3.5': 'gpt-3-5-turbo-jan-2024',
    'GPT-4o': 'gpt-4o-aug-2024',
    'GPT-4.1': 'gpt-4-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Cultural\s+Cultural Knowledge[\s\S]{0,120}Cultural Behavior Score Percentage/i,
      /Table 2:\s*Comparison of cultural competence/i,
      4000,
    );
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8, skipRe: /^(?:Model|Commonsense|Awareness)/i });
    const rows = parsed.map((r) => ({
      model: r.label,
      score: r.nums[3],
      metrics: {
        cultural_awareness: r.nums[0],
        cultural_commonsense: r.nums[1],
        cultural_value: r.nums[2],
        score_3_rate: r.nums[7],
      },
    }));
    if (rows.length < 14) throw new Error(`socialduolingo: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
