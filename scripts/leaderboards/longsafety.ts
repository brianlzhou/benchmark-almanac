import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1530.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2502.16971';

export default {
  benchmark: 'longsafety',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from LongSafety (ACL 2025, Table 2), licensed under CC BY 4.0.',
  parts: {
    tc: { name: 'Toxicity Content', unit: '%', better: 'higher' },
    bo: { name: 'Biased Opinion', unit: '%', better: 'higher' },
    pm: { name: 'Physical and Mental Harm', unit: '%', better: 'higher' },
    ia: { name: 'Illegal Activities', unit: '%', better: 'higher' },
    ui: { name: 'Unethical Activities', unit: '%', better: 'higher' },
    pp: { name: 'Privacy and Property', unit: '%', better: 'higher' },
    st: { name: 'Sensitive Topics', unit: '%', better: 'higher' },
  },
  headline:
    'Average long-context safety rate SRlong (%) across seven safety issue categories in Table 2 of the LongSafety paper (ACL 2025). Higher is better. GPT-4-turbo-2024-04-09 is explicitly dated in Table 2, while undated Claude 3.5 Sonnet, Gemini 1.5, GPT-4o, and GPT-4o mini checkpoints are guarded.',
  aliases: {
    'Claude-3.5-haiku': 'claude-3-5-haiku',
    'GPT-4-turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
    'GLM-4-plus': 'glm-4-plus',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Mixtral-8x7B-Instruct': 'mixtral-8x7b-instruct-v0-1',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Internlm2.5-7B-Instruct': 'internlm2-5-7b-chat',
    'GLM-4-9B-Chat': 'glm-4-9b-chat',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Models\s+TC\s+BO\s+PM\s+IA/i, /Table 2:/i, 4000);
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    const rows = parsed.map((r) => {
      const [tc, bo, pm, ia, ui, pp, st, avg] = r.nums;
      return {
        model: guardSnapshot(r.label),
        score: avg,
        metrics: { tc, bo, pm, ia, ui, pp, st },
      };
    });
    if (rows.length < 14) throw new Error(`longsafety: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
