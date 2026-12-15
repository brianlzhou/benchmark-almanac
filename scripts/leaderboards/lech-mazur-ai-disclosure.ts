import type { Leaderboard } from './types.ts';
import { biasRows, judgeBiasBoard } from '../lib/boards/lech-judge-bias.ts';
import { mdTables } from './big-bench-extra-hard.ts';
import { fetchText } from '../lib/util.ts';

const board = judgeBiasBoard('lech-mazur-ai-disclosure', 'ai_disclosure', 'AI draft vs. author only', 0);

export default {
  ...board,
  stats: {
    ...board.stats,
    proofreadingVsAuthor: { name: 'Proofreading vs. author only (percentage points)', unit: 'score' },
  },
  async fetch() {
    const md = await fetchText(board.feed);
    const result = biasRows(md, 'AI draft vs. author only', 0);
    const source = mdTables(md).find(t => ['Model', 'Judge'].includes(t.head[0]) && t.head.includes('AI draft vs. author only'));
    if (!source || source.rows.length !== result.length) throw new Error('Judge results misaligned');
    return result.map((row, i) => {
      const cells = source.rows[i];
      // These spreads describe signed comparisons or raw shares, never the absolute headline.
      const metrics: Record<string, number> = { ...row.metrics };
      const bounds = cells[2].match(/^([+-]?[\d.]+)%? to ([+-]?[\d.]+)%?$/);
      if (!bounds) throw new Error('Invalid reported interval');
      metrics.signedChangeLow = Number(bounds[1]);
      metrics.signedChangeHigh = Number(bounds[2]);
      const proofreading = source.head.indexOf('AI proofreading vs. author only');
      if (cells[proofreading]?.trim()) metrics.proofreadingVsAuthor = Number(cells[proofreading]);
      return { ...row, metrics };
    });
  },
} satisfies Leaderboard;
