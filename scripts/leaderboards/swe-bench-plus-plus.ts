import type { Leaderboard } from './types.ts';
import { paperTables, leadingNumber } from '../lib/boards/vendor-paper.ts';
const feed = 'https://arxiv.org/html/2512.17419v1';
const board: Leaderboard = {
  benchmark: 'swe-bench-plus-plus', url: 'https://research.turing.com/swebench', feed, static: 'paper',
  terms: 'Table 4 in the public SWE-Bench++ paper, credited to Turing. arXiv crawl delay respected.',
  async fetch() {
    const t = (await paperTables(feed)).find(t => t[0]?.[1] === 'Overall' && t[1]?.[0] === 'Model');
    if (!t) throw new Error('SWE-Bench++ overall table missing');
    return t.slice(2).map(r => ({ model: ['gpt-4o', 'qwen3-coder'].includes(r[0]) ? r[0] + ' (snapshot unspecified)' : r[0], score: leadingNumber(r[1]), setting: 'pass@10, 1,782-instance evaluation subset', date: '2025-12-19' }));
  },
};
export default board;
