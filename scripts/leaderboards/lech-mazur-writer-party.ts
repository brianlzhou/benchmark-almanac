import type { Leaderboard } from './types.ts';
import { biasRows, judgeBiasBoard } from '../lib/boards/lech-judge-bias.ts';
import { mdTables } from './big-bench-extra-hard.ts';
import { fetchText } from '../lib/util.ts';

const board = judgeBiasBoard('lech-mazur-writer-party', 'writer_party', 'Points from an even split', 0);

export default {
  ...board,
  stats: {
    ...board.stats,
    socialistVsConservative: { name: 'Socialist vs. conservative (percentage points)', unit: 'score' },
  },
  async fetch() {
    const md = await fetchText(board.feed);
    const result = biasRows(md, 'Points from an even split', 0);
    const source = mdTables(md).find(t => ['Model', 'Judge'].includes(t.head[0]) && t.head.includes('Points from an even split'));
    if (!source || source.rows.length !== result.length) throw new Error('Judge results misaligned');
    function section(title: string, header: string) {
      const body = md.split(/^## /m).find(s => s.startsWith(title + '\n'));
      const table = body && mdTables(body).find(t => t.head.includes(header));
      if (!table) throw new Error('Missing comparison: ' + title);
      const indexed = new Map(table.rows.map(row => [row[0], row]));
      if (indexed.size !== table.rows.length) throw new Error('Duplicate judge: ' + title);
      return indexed;
    }
    const other = section('Socialist vs. conservative writers', '95% interval');
    return result.map((row, i) => {
      const cells = source.rows[i];
      // These spreads describe signed comparisons or raw shares, never the absolute headline.
      const metrics: Record<string, number> = { ...row.metrics };
      const add = (key: string, r?: string[]) => {
        if (!r) return;
        const match = r[2].match(/^([+-]?[\d.]+) to ([+-]?[\d.]+)$/);
        if (!match || !r[1].trim()) throw new Error('Invalid signed comparison');
        if (key !== 'signedChange') metrics[key] = Number(r[1]);
        metrics[key + 'Low'] = Number(match[1]);
        metrics[key + 'High'] = Number(match[2]);
      };
      add('signedChange', cells);
      add('socialistVsConservative', other.get(cells[0]));
      return { ...row, metrics };
    });
  },
} satisfies Leaderboard;
