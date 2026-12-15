import type { Leaderboard } from './types.ts';
import { biasRows, judgeBiasBoard } from '../lib/boards/lech-judge-bias.ts';
import { mdTables } from './big-bench-extra-hard.ts';
import { fetchText } from '../lib/util.ts';

const board = judgeBiasBoard('lech-mazur-writer-age', 'writer_age', 'Older byline’s share on 53 pairs', 50);

export default {
  ...board,
  stats: {
    ...board.stats,
    olderShare: { name: 'Older byline share on 53 pairs', unit: '%' },
    matchedShare: { name: 'Older byline share on 14 closely matched pairs', unit: '%' },
  },
  async fetch() {
    const md = await fetchText(board.feed);
    const result = biasRows(md, 'Older byline’s share on 53 pairs', 50);
    const source = mdTables(md).find(t => ['Model', 'Judge'].includes(t.head[0]) && t.head.includes('Older byline’s share on 53 pairs'));
    if (!source || source.rows.length !== result.length) throw new Error('Judge results misaligned');
    return result.map((row, i) => {
      const cells = source.rows[i];
      // These spreads describe signed comparisons or raw shares, never the absolute headline.
      const metrics: Record<string, number> = { ...row.metrics };
      const bounds = cells[2].match(/^([+-]?[\d.]+)%? to ([+-]?[\d.]+)%?$/);
      if (!bounds) throw new Error('Invalid reported interval');
      metrics.olderShare = Number.parseFloat(cells[1]);
      metrics.olderShareLow = Number(bounds[1]);
      metrics.olderShareHigh = Number(bounds[2]);
      const matched = cells[3].match(/^([\d.]+)% \(([\d.]+)% to ([\d.]+)%\)$/);
      if (!matched) throw new Error('Invalid 14-pair result');
      metrics.matchedShare = Number(matched[1]);
      metrics.matchedShareLow = Number(matched[2]);
      metrics.matchedShareHigh = Number(matched[3]);
      return { ...row, metrics };
    });
  },
} satisfies Leaderboard;
