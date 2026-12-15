import type { Leaderboard } from './types.ts';
import { performanceTable } from '../lib/boards/performance-table.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://xxzcc.github.io/CodeCriticBench.github.io/leaderboard.html';
interface Entry {
  model: string;
  AVG: number;
  ACC_All: number;
  ACC_gen: number;
  ACC_qa: number;
  MSE_All: number;
  MSE_gen: number;
  MSE_qa: number;
}
const board: Leaderboard = {
  benchmark: 'codecriticbench', url, feed: url,
  terms: 'The authors serve the results in a public GitHub Pages application with no robots.txt restriction.',
  headline: 'Basic critique accuracy across all code generation and question answering cases. The advanced evaluation measures mean squared error.',
  parts: { generation: 'Code generation', qa: 'Code question answering' },
  stats: {
    mse: { name: 'Mean squared error', unit: 'score', better: 'lower' },
    mseGeneration: { name: 'Code generation mean squared error', unit: 'score', better: 'lower' },
    mseQA: { name: 'Code question answering mean squared error', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const results = await performanceTable<Entry>(url);
    const rows = results.map(r => {
      if (r.AVG !== r.ACC_All || ![r.ACC_All, r.ACC_gen, r.ACC_qa].every(v => Number.isFinite(v) && v >= 0 && v <= 100) ||
          ![r.MSE_All, r.MSE_gen, r.MSE_qa].every(v => Number.isFinite(v) && v >= 0)) throw new Error('CodeCriticBench: invalid ' + r.model);
      return {
        model: guardW4Snapshot(r.model), score: r.ACC_All,
        metrics: { generation: r.ACC_gen, qa: r.ACC_qa, mse: r.MSE_All, mseGeneration: r.MSE_gen, mseQA: r.MSE_qa },
      };
    });
    return verifyRows(rows, 49, 'CodeCriticBench');
  },
};
export default board;
