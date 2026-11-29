// DSEval benchmarks data science agents across Kaggle, Exercise, LeetCode, and Stack Overflow problem sets.
// Table 17 of arXiv:2402.17168 reports pass rates (%) across all four DSEval splits at greedy temperature 0.0.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2402.17168';
const round2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'dseval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2402.17168',
  feed,
  terms: 'The authors publish Table 17 on arXiv. https://arxiv.org/abs/2402.17168',
  aliases: {
    'CodeLlama-34B': 'codellama-34b-instruct',
    'Gemini-Pro': 'gemini-1-0-pro',
    'GPT-3.5 (v0613)': 'gpt-3-5-turbo-jun-2023',
    'GPT-3.5': 'gpt-3-5-turbo-jan-2024',
    'GPT-4': 'gpt-4-jun-2023',
    'GPT-4-Turbo': 'gpt-4-turbo-apr-2024',
  },
  parts: {
    kaggle: { name: 'DSEval-Kaggle', group: 'Split' },
    exercise: { name: 'DSEval-Exercise', group: 'Split' },
    leetcode: { name: 'DSEval-LeetCode', group: 'Split' },
    so: { name: 'DSEval-SO', group: 'Split' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t17 = tables.find((t) =>
      t[0]?.includes('Model') &&
      t[0]?.includes('Kaggle') &&
      t[0]?.includes('Exercise') &&
      t[0]?.includes('LeetCode') &&
      t[0]?.includes('SO'),
    );
    if (!t17) throw new Error('Missing DSEval Table 17');

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const cells of t17.slice(1)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      const temp = (cells[1] ?? '').trim();
      const repeat = (cells[2] ?? '').trim();
      if (!model || temp !== '0.0' || (repeat !== '0' && repeat !== '')) continue;
      if (seen.has(model)) continue;
      const kaggle = numberCell(cells[3] ?? '');
      const exercise = numberCell(cells[4] ?? '');
      const leetcode = numberCell(cells[5] ?? '');
      const so = numberCell(cells[6] ?? '');
      if (![kaggle, exercise, leetcode, so].every(Number.isFinite)) continue;
      seen.add(model);
      rows.push({
        model,
        score: round2((kaggle + exercise + leetcode + so) / 4),
        metrics: { kaggle, exercise, leetcode, so },
      });
    }
    return checked(rows, 5);
  },
};

export default board;
