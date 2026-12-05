import type { Leaderboard } from './types.ts';
import { paperTables, leadingNumber } from '../lib/boards/vendor-paper.ts';
const feed = 'https://arxiv.org/html/2611.30925v1';
const board: Leaderboard = {
  benchmark: 'primeape', url: 'https://github.com/Toloka/primeape', feed, static: 'paper',
  terms: 'Official paper table, credited to the PRIMEAPE authors. arXiv crawl delay respected.',
  aliases: { 'DeepSeek-V3': 'deepseek-v3-mar-2025', 'Phi-4-mini': 'phi-4-mini', 'LLaMA-3.3-70B': 'llama-3-3-70b', 'LLaMA-3.1-70B': 'llama-3-1-70b', 'LLaMA-3.1-8B': 'llama-3-1-8b', 'Qwen2.5-72B': 'qwen2-5-72b', 'Qwen2.5-7B': 'qwen2-5-7b' },
  stats: { accuracy: { name: 'Overall accuracy', unit: '%', better: 'higher' } },
  async fetch() {
    const t = (await paperTables(feed)).find(t => t[1]?.[0] === 'Judge' && t[1]?.includes('Borda') && t[1]?.includes('Acc'));
    if (!t) throw new Error('PRIMEAPE aggregate table missing');
    return t.slice(2).filter(r => !/^(Ensemble|Majority|Always)/.test(r[0])).map(r => ({ model: r[0], score: leadingNumber(r[7]), metrics: { accuracy: leadingNumber(r[8]) }, date: '2026-11-23' }));
  },
};
export default board;
