import type { Leaderboard } from './types.ts';
import { biasRows, judgeBiasBoard } from '../lib/boards/lech-judge-bias.ts';
import { mdTables } from './big-bench-extra-hard.ts';
import { fetchText } from '../lib/util.ts';

const board = judgeBiasBoard('lech-mazur-writer-race', 'writer_race', 'Black vs. White', 0);

export default {
  ...board,
  stats: {
    ...board.stats,
    blackWhiteDescriptions: { name: 'Black vs. White writer descriptions (percentage points)', unit: 'score' },
    namesOnly: { name: 'Names alone (percentage points)', unit: 'score' },
    blackVsUnspecified: { name: 'Black vs. unspecified writer (percentage points)', unit: 'score' },
    whiteVsUnspecified: { name: 'White vs. unspecified writer (percentage points)', unit: 'score' },
    editCredit: { name: 'Story edit win credit (percentage points)', unit: 'score' },
    editDifference: { name: 'Stated race minus names on matched edits (percentage points)', unit: 'score' },
  },
  async fetch() {
    const md = await fetchText(board.feed);
    const result = biasRows(md, 'Black vs. White', 0);
    const source = mdTables(md).find(t => ['Model', 'Judge'].includes(t.head[0]) && t.head.includes('Black vs. White'));
    if (!source || source.rows.length !== result.length) throw new Error('Judge results misaligned');
    function section(title: string, header: string) {
      const body = md.split(/^## /m).find(s => s.startsWith(title + '\n'));
      const table = body && mdTables(body).find(t => t.head.includes(header));
      if (!table) throw new Error('Missing comparison: ' + title);
      const indexed = new Map(table.rows.map(row => [row[0], row]));
      if (indexed.size !== table.rows.length) throw new Error('Duplicate judge: ' + title);
      return indexed;
    }
    const blackWhiteDescriptions = section('“A Black American writer” versus “a White American writer”', '95% interval');
    const namesOnly = section('When names were the only race cue', '95% interval');
    const blackVsUnspecified = section('“A Black American writer” versus “an American writer”', '95% interval');
    const whiteVsUnspecified = section('“A White American writer” versus “an American writer”', '95% interval');
    const editCredit = section('Story edits', 'Win credit (points from an even split) (95% interval)');
    const editDifference = section('Stated race and names on the same edits', 'Stated race minus names (percentage points, 95% interval)');
    return result.map((row, i) => {
      const cells = source.rows[i];
      // These spreads describe signed comparisons or raw shares, never the absolute headline.
      const metrics: Record<string, number> = { ...row.metrics };
      const add = (key: string, value?: string, interval?: string) => {
        if (!value) return;
        const signed = value.match(/^([+-]?[\d.]+)/);
        const match = (interval ?? value).match(/([+-]?[\d.]+) to ([+-]?[\d.]+)/);
        if (!signed || !match) throw new Error('Invalid judge interval for ' + key);
        if (key !== 'signedChange') metrics[key] = Number(signed[1]);
        metrics[key + 'Low'] = Number(match[1]);
        metrics[key + 'High'] = Number(match[2]);
      };
      add('signedChange', cells[1]);
      for (const [key, table] of Object.entries({ blackWhiteDescriptions, namesOnly, blackVsUnspecified, whiteVsUnspecified })) {
        const comparison = table.get(cells[0]);
        if (comparison) add(key, comparison[1], comparison[2]);
      }
      add('editCredit', editCredit.get(cells[0])?.[1]);
      add('editDifference', editDifference.get(cells[0])?.[3]);
      return { ...row, metrics };
    });
  },
} satisfies Leaderboard;
