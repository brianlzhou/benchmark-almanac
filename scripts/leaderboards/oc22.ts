import type { Leaderboard } from './types.ts';
import { paperHtml, numberCell, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2206.08917';
export default {
  benchmark: 'oc22', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'The headline is the plain mean of ID and OOD IS2RE-Total test energy MAE in eV. Lower is better.',
  parts: { id: 'ID energy MAE', ood: 'OOD energy MAE' },
  stats: { idWithin: { name: 'ID energy within threshold', unit: '%', better: 'higher' }, oodWithin: { name: 'OOD energy within threshold', unit: '%', better: 'higher' } },
  async fetch() {
    const ts = paperTables(await paperHtml(feed)).map(grid).filter(t => t[0]?.[0] === 'IS2RE-Total Test' && t[1]?.[0] === 'Approach');
    if (ts.length !== 1) throw new Error('OC22 IS2RE test table changed');
    let training = '';
    return checked(ts[0].slice(3).filter(r => ['Direct', 'Relaxation'].includes(r[0])).flatMap(r => {
      if (r[1]) training = r[1].replace(/\\rightarrow/g, ' to ');
      if (/Baseline/.test(r[2])) return [];
      const id = numberCell(r[3]), ood = numberCell(r[4]);
      return [{ model: r[2].replace(/\*$/, ''), setting: `${r[0]}, ${training}${r[2].endsWith('*') ? ', S2EF pretrained' : ''}`, score: (id + ood) / 2,
        metrics: { id, ood, idWithin: numberCell(r[5]), oodWithin: numberCell(r[6]) } }];
    }), 15);
  },
} satisfies Leaderboard;
