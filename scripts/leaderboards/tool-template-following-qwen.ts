// Tool-Template-Following (Qwen / Alibaba) results from Table 2 (T2) of arXiv:2603.00729
// (Qwen3-Coder-Next Technical Report). Headline is Avg. pass rate (%) across five IDE/CLI tool-call
// prompt scaffolds, with each individual scaffold kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2603.00729';
const HTML = 'https://arxiv.org/html/2603.00729';

const board: Leaderboard = {
  benchmark: 'tool-template-following-qwen',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Table 2)`,
  terms: PAPER_TERMS,
  parts: {
    scaffold1: { name: 'Scaffold 1', group: 'Scaffold' },
    scaffold2: { name: 'Scaffold 2', group: 'Scaffold' },
    scaffold3: { name: 'Scaffold 3', group: 'Scaffold' },
    scaffold4: { name: 'Scaffold 4', group: 'Scaffold' },
    scaffold5: { name: 'Scaffold 5', group: 'Scaffold' },
  },
  aliases: {
    'GPT-5-2': 'gpt-5-2',
    'Claude-sonnet-4-5': 'claude-sonnet-4-5',
    'Gemini-3-pro': 'gemini-3-pro',
    'Deepseek-v3.2': 'deepseek-v3-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Scaffold 1' && g[0]?.[6] === 'Avg.',
    );
    if (!t) throw new Error('Tool-Template-Following Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 7 || !r[0]?.trim()) continue;
      rows.push({
        model: r[0].trim(),
        score: numberCell(r[6]),
        metrics: {
          scaffold1: numberCell(r[1]),
          scaffold2: numberCell(r[2]),
          scaffold3: numberCell(r[3]),
          scaffold4: numberCell(r[4]),
          scaffold5: numberCell(r[5]),
        },
      });
    }
    return checked(rows, 10);
  },
};
export default board;
