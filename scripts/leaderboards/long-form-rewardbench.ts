import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.12963';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'long-form-rewardbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Long-form RewardBench (arXiv:2603.12963, Table 2), arXiv perpetual non-exclusive license.',
  parts: {
    qa: { name: 'QA', group: 'Subsets', unit: '%', better: 'higher' },
    rag: { name: 'RAG', group: 'Subsets', unit: '%', better: 'higher' },
    chat: { name: 'Chat', group: 'Subsets', unit: '%', better: 'higher' },
    writing: { name: 'Writing', group: 'Subsets', unit: '%', better: 'higher' },
    reasoning: { name: 'Reasoning', group: 'Subsets', unit: '%', better: 'higher' },
  },
  headline:
    'Overall Long-form RewardBench preference accuracy (%) across five subsets (QA, RAG, Chat, Writing, Reasoning) from Table 2 of arXiv:2603.12963. Higher is better. Exact API and Hugging Face checkpoints follow Table 2.',
  aliases: {
    'Skywork/Skywork-Reward-V2-Llama-3.2-3B': 'skywork-reward-v2-llama-3-2-3b',
    'openai/gpt-4.1-2025-04-14': 'gpt-4-1',
    'anthropic/claude-opus-4-20250514': 'claude-opus-4',
    'google/gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025',
    'Skywork/Skywork-Reward-V2-Llama-3.1-8B': 'skywork-reward-v2-llama-3-1-8b',
    'Skywork/Skywork-Reward-Gemma-2-27B-v0.2': 'skywork-reward-gemma-2-27b-v0-2',
    'anthropic/claude-3-7-sonnet-20250219': 'claude-3-7-sonnet',
    'anthropic/claude-3-5-sonnet-20240620': 'claude-3-5-sonnet',
    'Skywork/Skywork-Reward-Llama-3.1-8B-v0.2': 'skywork-reward-llama-3-1-8b-v0-2',
    'openai/gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:\s*Top performing models on Long-form RewardBench/i.test(t.caption) &&
        t.rows.some((r) => /gpt-4\.1-2025-04-14/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('long-form-rewardbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Model|Long-form-RM)$/i.test(raw) || isRefRow(raw)) continue;
      // r[1] is Type (Classifier / Generative), r[2..7] are Score, QA, RAG, Chat, Writing, Reasoning
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [score, qa, rag, chat, writing, reasoning] = nums;
      rows.push({
        model: raw,
        score,
        metrics: { qa, rag, chat, writing, reasoning },
      });
    }
    if (rows.length !== 22) {
      throw new Error(`long-form-rewardbench: expected 22 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
