// The authors publish a validation table for all 17 configurations in Figure 3.
import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';

const board: Leaderboard = {
  benchmark: 'hiddenbench',
  url: 'https://arxiv.org/abs/2505.11556',
  feed: 'https://raw.githubusercontent.com/Yassellee/HiddenBench_ICML/3be6ca16973e4fb751ffc0dfb7eb11f2d28335d1/docs/paper_result_validation.md',
  terms:
    'The authors reproduce Figure 3 of arXiv:2505.11556 in their MIT-licensed repository. The pinned validation table combines all 65 tasks.',
  headline:
    'Hidden Profile accuracy after discussion averages ten sessions per task. The comparison shows accuracy before discussion, the gain from discussion and the gap to the Full Profile result. Gains and gaps use percentage points.',
  static: 'paper',
  harnesses: 'system',
  stats: {
    before: { name: 'Before discussion', unit: '%', better: 'higher' },
    full: { name: 'Full Profile before discussion', unit: '%', better: 'higher' },
    gain: { name: 'Discussion gain in percentage points', unit: 'score', better: 'higher' },
    gap: { name: 'Gap to Full Profile in percentage points', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const input = await fetchText(board.feed!);
    if (
      createHash('sha256').update(input).digest('hex') !== '5045e98c78fb497cec67e97b6d08c4a4d375d71d67cea4094ba829de09bf8989'
    )
      throw new Error('Review changed HiddenBench validation data');
    const rows = input
      .split(/\r?\n/)
      .filter((line) => line.startsWith('| '))
      .slice(2);
    if (rows.length !== 17) throw new Error('Expected all 17 HiddenBench configurations');
    const pct = (x: string) => {
      if (!/^[+-]?(?:0\.\d{3}|1\.000)$/.test(x)) throw new Error('Unexpected HiddenBench value');
      return Math.round(Number(x) * 1000) / 10;
    };
    return rows.map((line) => {
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((x) => x.trim());
      if (cells.length !== 10 || cells[4] !== cells[5] || cells[7] !== cells[8] || pct(cells[6]) !== 0 || pct(cells[9]) !== 0)
        throw new Error('Figure 3 validation mismatch');
      const id = cells[0];
      const mode = id.match(/-(minimal|medium)$/)?.[1];
      const model = id === 'llama-4' ? 'Llama 4 Maverick' : id.replace(/-(minimal|medium)$/, '');
      const score = pct(cells[2]);
      const metrics = { before: pct(cells[1]), full: pct(cells[3]), gain: pct(cells[4]), gap: pct(cells[7]) };
      if (Math.abs(score - metrics.before - metrics.gain) > 0.101 || Math.abs(score - metrics.full - metrics.gap) > 0.101)
        throw new Error('Inconsistent HiddenBench gains');
      return {
        model,
        score,
        harness: 'HiddenBench group discussion',
        ...(mode ? { setting: mode + ' reasoning' } : {}),
        trials: 10,
        metrics,
      };
    });
  },
};
export default board;
