import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { paperHtml } from './arxiv-throttled.ts';
import { paperTables, grid } from './arxiv-span-tables.ts';
import { num } from '../html.ts';

const ARXIV = '2501.08313';
const URL = `https://arxiv.org/abs/${ARXIV}`;
const FEED = `https://arxiv.org/html/${ARXIV}`;

const ALIASES: Record<string, string> = {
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
};

export function minimaxInhouseBoard(benchmark: string, colRegex: RegExp, label: string, minRows = 9): Leaderboard {
  return {
    benchmark,
    static: 'paper',
    url: URL,
    feed: FEED,
    terms: 'Evaluation scores reported in Table 12 of arXiv:2501.08313 (MiniMax, 2025).',
    headline: `MiniMax in-house ${label} benchmark score (%) from Table 12 of the MiniMax-01 technical report (arXiv:2501.08313).`,
    aliases: ALIASES,
    async fetch(): Promise<LeaderboardRow[]> {
      const html = await paperHtml(FEED);
      const tables = paperTables(html).map(grid);
      const t = tables.find(
        (g) => g[0]?.some((c) => /General Assistant/i.test(c)) && g[0]?.some((c) => colRegex.test(c.trim())),
      );
      if (!t) throw new Error(`${benchmark}: Table 12 not found`);
      const col = t[0].findIndex((c) => colRegex.test(c.trim()));
      const rows: LeaderboardRow[] = [];
      for (let i = 1; i < t.length; i++) {
        const model = (t[i][0] ?? '').replace(/\s+/g, ' ').trim();
        const score = num(t[i][col]);
        if (!model || score === undefined) continue;
        rows.push({ model, score });
      }
      if (rows.length < minRows) throw new Error(`${benchmark}: expected >=${minRows} rows, got ${rows.length}`);
      return rows;
    },
  };
}
