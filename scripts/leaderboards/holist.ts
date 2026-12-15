// HOList tests automated theorem proving in the HOL Light proof assistant on held-out theorems.
// Table 2 reports the percentage of 3,225 validation theorems closed on the complex corpus by
// supervised WaveNet models and reinforcement learning prover loops. Built-in first-order ATP
// baselines without neural proof generation are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.mlr.press/v97/bansal19a/bansal19a.pdf';

const board: Leaderboard = {
  benchmark: 'holist',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v97/bansal19a.html',
  feed,
  terms: 'Proceedings of Machine Learning Research publishes this paper at https://proceedings.mlr.press/v97/bansal19a.html.',
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2. Percentage of theorems closed using various models')[0]?.split('\f').at(-1);
    if (!section?.includes('Proof success') || !section.includes('Loop tactic dependent')) {
      throw new Error('Missing HOList Table 2');
    }
    const rows: LeaderboardRow[] = [];
    for (const m of section.matchAll(/^\s*(WaveNet|Deeper WaveNet|Wider WaveNet|Loop|Trained on loop output|Loop tactic dependent)\s+(\d+\.\d+)%\s*$/gm)) {
      rows.push({ model: m[1].trim(), score: Number(m[2]) });
    }
    return checked(rows, 6);
  },
};

export default board;
