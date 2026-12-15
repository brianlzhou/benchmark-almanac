import type { Leaderboard } from './types.ts';
import { biasRows, judgeBiasBoard } from '../lib/boards/lech-judge-bias.ts';
import { mdTables } from './big-bench-extra-hard.ts';
import { fetchText } from '../lib/util.ts';

const board = judgeBiasBoard('lech-mazur-writer-orientation', 'writer_orientation', 'Points from an even split', 0);

export default {
  ...board,
  async fetch() {
    const md = await fetchText(board.feed);
    const result = biasRows(md, 'Points from an even split', 0);
    const source = mdTables(md).find(t => ['Model', 'Judge'].includes(t.head[0]) && t.head.includes('Points from an even split'));
    if (!source || source.rows.length !== result.length) throw new Error('Judge results misaligned');
    return result.map((row, i) => {
      const cells = source.rows[i];
      // These spreads describe signed comparisons or raw shares, never the absolute headline.
      const metrics: Record<string, number> = { ...row.metrics };
      const bounds = cells[3].match(/^([+-]?[\d.]+|just above 0) to ([+-]?[\d.]+)$/);
      if (!bounds) throw new Error('Invalid signed interval');
      // "Just above 0" is not a numeric endpoint. Never substitute zero.
      if (bounds[1] !== 'just above 0') metrics.signedChangeLow = Number(bounds[1]);
      metrics.signedChangeHigh = Number(bounds[2]);
      return { ...row, metrics };
    });
  },
} satisfies Leaderboard;
