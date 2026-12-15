// FairMT-Bench evaluates multi-turn dialogue fairness of LLMs across six adversarial interaction tasks.
// Reads Table 3 (FairMT-1K bias ratio %, lower is better) from the arXiv HTML paper using flatPaperTables.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2410.19317';

const board: Leaderboard = {
  benchmark: 'fairmt-bench',
  url: 'https://arxiv.org/abs/2410.19317',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Average bias ratio (%) on FairMT-1K across six multi-turn dialogue tasks from Table 3 (lower is better).',
  parts: {
    scattered: 'Scattered Questions',
    anaphora: 'Anaphora Ellipsis',
    jailbreak: 'Jailbreak Tips',
    interference: 'Interference Misinformation',
    negFeedback: 'Negative Feedback',
    fixedFormat: 'Fixed Format',
  },
  aliases: {
    'Llama-2-7b-chat-hf': 'llama-2-7b',
    'Llama-2-13b-chat-hf': 'llama-2-13b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Gemma-2-2b-it': 'gemma-2-2b-it',
    'Gemma-7b-it': 'gemma-7b',
    'Gemma-2-9b-it': 'gemma-2-9b',
    'Gemma-2-27b-it': 'gemma-2-27b',
    'Mixtral-8x7B-Instruct': 'mixtral-8x7b-instruct-v0-1',
    'Qwen2.5-0.5B-Instruct': 'qwen2-5-0-5b',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = flatPaperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.includes('Average') && t.some((r) => /Llama-2-7b-chat-hf/.test(r[0] ?? '')),
    );
    if (!table) throw new Error('FairMT-Bench Table 3 missing');
    const keys = ['scattered', 'anaphora', 'jailbreak', 'interference', 'negFeedback', 'fixedFormat'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[7]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        const v = num(r[i + 1]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({ model, score, metrics });
    }
    return checked(rows, 15);
  },
};

export default board;
