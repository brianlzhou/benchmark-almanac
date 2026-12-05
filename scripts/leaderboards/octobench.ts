import type { Leaderboard } from './types.ts';
import { paperTables, leadingNumber } from '../lib/boards/vendor-paper.ts';
const feed = 'https://arxiv.org/html/2601.10343v1';
const board: Leaderboard = {
  benchmark: 'octobench', url: 'https://github.com/MiniMax-AI/mini-vela', feed, static: 'paper',
  terms: 'Official OctoBench paper results, credited to MiniMax. arXiv crawl delay respected.',
  aliases: { 'ChatGLM-4.6': 'glm-4-6', 'Doubao-Seed-1.8': 'doubao-seed-1-8' },
  stats: { csr: { name: 'Checklist satisfaction rate', unit: '%', better: 'higher' } },
  async fetch() {
    const t = (await paperTables(feed)).find(t => t[0]?.includes('Overall Average') && t[1]?.includes('Avg. ISR'));
    if (!t) throw new Error('OctoBench aggregate table missing');
    return t.slice(2).map(r => ({ model: r[0], score: leadingNumber(r[7]), metrics: { csr: leadingNumber(r[8]) }, setting: 'average across three checklist judges', date: '2026-01-15' }));
  },
};
export default board;
