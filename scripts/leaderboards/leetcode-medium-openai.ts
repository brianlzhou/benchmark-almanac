// GPT-4 Technical Report, Table 1, page 5. Table 10 independently prints the GPT-4 percentage.
// The March paper does not identify a Turbo snapshot for GPT-3.5.
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://cdn.openai.com/papers/gpt-4.pdf';
const total = 80;
export default {
  benchmark: 'leetcode-medium-openai',
  url: feed + '#page=5',
  feed,
  static: 'paper',
  host: 'OpenAI',
  terms: 'OpenAI publishes the exam results in the GPT-4 Technical Report.',
  headline: 'Percentage solved on the 80 medium problems in OpenAI’s March 2023 set. The table reports two GPT-4 columns and one GPT-3.5 column.',
  aliases: { 'GPT-4': 'gpt-4-mar-2023' },
  stats: {
    solved: { name: 'Solved', unit: 'count', better: 'higher' },
    problems: { name: 'Problems', unit: 'count' },
  },
  async fetch() {
    const pages = (await pdfText(feed)).split('\f');
    if (!pages[0]?.includes('GPT-4 Technical Report') || !pages[0].includes('27 Mar 2023'))
      throw new Error('Review the GPT-4 report edition');
    const lines = (pages[4] ?? '').trim().split('\n').map(s => s.trim().replace(/\s+/g, ' '));
    const row = lines.filter(s => s.startsWith('Leetcode (medium)'));
    if (lines[0] !== 'Exam GPT-4 GPT-4 (no vision) GPT-3.5' ||
        !lines.some(s => s.startsWith('Table 1. GPT performance on academic and professional exams.')) ||
        row.length !== 1 || row[0] !== 'Leetcode (medium) 21 / 80 21 / 80 8 / 80')
      throw new Error('Review Table 1 Leetcode medium columns');
    const summary = (pages[30] ?? '').replace(/\s+/g, ' ');
    if (!summary.includes('Table 10. Contamination data for Exams (Details).') ||
        !summary.includes('Leetcode (medium) 80 0.00% 26.25% 26.25% N/A N/A'))
      throw new Error('Review Table 10 Leetcode medium denominator or percentage');

    const counts = [...row[0].matchAll(/(\d+) \/ (\d+)/g)];
    return [
      { model: 'GPT-4', setting: 'GPT-4 column' },
      { model: 'GPT-4', setting: 'No vision' },
      { model: 'GPT-3.5', setting: 'GPT-3.5 comparison' },
    ].map((entry, i) => {
      const solved = Number(counts[i][1]);
      return { ...entry, score: 100 * solved / total, metrics: { solved, problems: total } };
    });
  },
} satisfies Leaderboard;
