// The board sorts by Avg_ES first. The authors' evaluation protocol specifies
// executable Pass@k for ExecRepoBench, so retain both complete-set measures.
// Published Avg_Pass@1 is not a macro average of the six completion types.
import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { performanceTable } from '../lib/boards/performance-table.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://execrepobench.github.io/leaderboard.html';
const groups = {
  Random: { Span: 'Span', Singleline: 'Single line', Multiline: 'Multiple lines' },
  Grammar: { Expression: 'Expression', Statement: 'Statement', Function: 'Function' },
};
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = { similarity: { name: 'Edit similarity', unit: '%', better: 'higher' } };
for (const [group, types] of Object.entries(groups)) {
  for (const [field, name] of Object.entries(types)) {
    const key = group + '_' + field;
    parts[key] = { group: group + ' completion', name };
    stats[key + 'ES'] = { name: name + ' edit similarity', unit: '%', better: 'higher' };
  }
}
const board: Leaderboard = {
  benchmark: 'execrepobench', url, feed: url, parts, stats,
  terms: 'The authors publish the leaderboard data in the GitHub Pages application with no robots.txt restriction.',
  headline: 'Average Pass@1 across all executable completions. The original leaderboard sorts by edit similarity first and breaks ties on Pass@1.',
  async fetch() {
    const data = await performanceTable<Record<string, string>>(url);
    const rows = data.map(r => {
      const read = (key: string) => {
        const v = r[key];
        if (!v?.trim() || !(+v >= 0 && +v <= 100)) throw new Error('ExecRepoBench: invalid ' + key);
        return Number(v);
      };
      if (!r.model?.trim() || !/^(?:\d+(?:\.\d+)?\/)?\d+(?:\.\d+)?B$/.test(r.Size)) throw new Error('ExecRepoBench: invalid size');
      const model = r.model + '-' + r.Size;
      const sizes = r.Size.slice(0, -1).split('/').map(Number);
      const metrics: Record<string, number> = { similarity: read('Avg_ES') };
      for (const key in parts) {
        metrics[key] = read(key + '_Pass@1');
        metrics[key + 'ES'] = read(key + '_ES');
      }
      if (sizes.length === 2) {
        stats.active = { name: 'Active parameters', unit: 'billions', better: 'lower' };
        metrics.active = sizes[0];
      }
      return { model, params: sizes.at(-1), score: read('Avg_Pass@1'), metrics };
    });
    return verifyRows(rows, 33, 'ExecRepoBench');
  },
};
export default board;
