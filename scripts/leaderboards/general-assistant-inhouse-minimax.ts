import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2501.08313';

// Table 12 of MiniMax (2025), "MiniMax-01: Scaling Foundation Models with Lightning Attention"
// (arXiv:2501.08313): Performance of MiniMax-Text-01 on in-house benchmarks.
export default {
  benchmark: 'general-assistant-inhouse-minimax',
  static: 'paper',
  headline: 'MiniMax in-house General Assistant benchmark score (%) from Table 12 of the MiniMax-01 technical report (arXiv:2501.08313).',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 12 of arXiv:2501.08313 (MiniMax, 2025).',
  aliases: {
    'GPT-4o (11-20)': 'gpt-4o-nov-2024',
    'GPT-4o (08-06)': 'gpt-4o-aug-2024',
    'GPT-4o (05-13)': 'gpt-4o-may-2024',
    'Claude-3.5-Sonnet (10-22)': 'claude-3-5-sonnet-october-2024',
    'Claude-3.5-Sonnet (06-20)': 'claude-3-5-sonnet',
    'Gemini-2.0-Flash (exp)': 'gemini-2-0-flash-dec-2024',
    'Qwen2.5-72B-Inst.': 'qwen2-5-72b',
    'DeepSeek-V3': 'deepseek-v3',
    'Llama-3.1-405B-Inst.': 'llama-3-1-405b',
    'MiniMax-Text-01': 'minimax-text-01',
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) =>
        g[0]?.some((c) => /General Assistant/i.test(c)) &&
        g[0]?.some((c) => /Creative Writing/i.test(c)),
    );
    if (!t) throw new Error('general-assistant-inhouse-minimax: Table 12 not found');
    const col = t[0].findIndex((c) => /General Assistant/i.test(c));

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < t.length; i++) {
      const model = (t[i][0] ?? '').replace(/\s+/g, ' ').trim();
      const score = num(t[i][col]);
      if (!model || score === undefined) continue;
      rows.push({ model, score });
    }
    if (rows.length < 10) throw new Error(`general-assistant-inhouse-minimax: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
