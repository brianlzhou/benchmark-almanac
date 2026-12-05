import type { Leaderboard } from './types.ts';
import { paperHtml, numberCell, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2410.12771';
export default {
  benchmark: 'omat24', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'WBM test energy MAE in meV per atom, from the paper appendix. Lower is better. Matbench Discovery scores are separate.',
  parts: { idEnergy: 'ID test energy', compositionEnergy: 'OOD composition test energy', elementEnergy: 'OOD element test energy' },
  stats: { forces: { name: 'WBM force MAE in meV per angstrom', unit: 'score', better: 'lower' }, stress: { name: 'WBM stress MAE in meV per cubic angstrom', unit: 'score', better: 'lower' } },
  async fetch() {
    const ts = paperTables(await paperHtml(feed)).map(grid).filter(t => t[0]?.includes('WBM test') && t[0]?.includes('OOD element test'));
    if (ts.length !== 1) throw new Error('OMat24 test table changed');
    return checked(ts[0].slice(2).map(r => ({ model: r[0], score: numberCell(r[1]), metrics: {
      forces: numberCell(r[2]), stress: numberCell(r[3]), idEnergy: numberCell(r[4]), compositionEnergy: numberCell(r[7]), elementEnergy: numberCell(r[10]),
    } })), 4);
  },
} satisfies Leaderboard;
