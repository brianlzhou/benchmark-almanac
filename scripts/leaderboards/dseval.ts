// DSEval benchmarks data science agents across Kaggle, Exercise, LeetCode, and Stack Overflow problem sets.
// Table 5 of arXiv:2402.17168 reports pass rates (%) across all four DSEval splits at greedy temperature 0.0.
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
  terms: 'The authors publish Table 5 on arXiv. https://arxiv.org/abs/2402.17168',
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
  stats: {
    repeatIndex: { name: 'Reported repeat index', unit: 'index',
      note: 'This is the zero-based run identifier for the headline result at temperature 0.0.' },
    ...Object.fromEntries([1, 2].flatMap(index =>
      ['Kaggle', 'Exercise', 'LeetCode', 'SO'].map(split => [
        'repeat' + index + split, { name: 'DSEval-' + split + ' at temperature 0.0, repeat ' + index, unit: '%', better: 'higher' },
      ]))),
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const table = tables.find((t) =>
      t[0]?.includes('Model') &&
      t[0]?.includes('Kaggle') &&
      t[0]?.includes('Exercise') &&
      t[0]?.includes('LeetCode') &&
      t[0]?.includes('SO'),
    );
    if (!table || table[0].join('|') !== 'Model|Temp|Repeat|Kaggle|Exercise|LeetCode|SO') {
      throw new Error('Missing DSEval Table 5');
    }

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const cells of table.slice(1)) {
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
      const metrics: Record<string, number> = { kaggle, exercise, leetcode, so };
      if (repeat === '0') {
        metrics.repeatIndex = Number(repeat);
        for (const other of table.slice(1)) {
          if (other[0] !== model || other[1] !== temp || !/^[12]$/.test(other[2])) continue;
          for (const col of [3, 4, 5, 6]) {
            const key = 'repeat' + other[2] + table[0][col];
            if (key in metrics) throw new Error('Duplicate DSEval repeat for ' + model);
            metrics[key] = numberCell(other[col]);
          }
        }
      }
      rows.push({
        model,
        score: round2((kaggle + exercise + leetcode + so) / 4),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
