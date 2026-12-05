import type { Leaderboard } from './types.ts';
import { paperHtml, numberCell, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2509.17862';
export default {
  benchmark: 'oc25', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'Test energy MAE in eV. Lower is better. The UMA row without a total energy score is not ranked.',
  parts: { solvent: 'OOD solvent energy', ion: 'OOD ion energy', both: 'OOD both energy', solvation: 'Solvation energy' },
  stats: { forces: { name: 'Test force MAE in eV per angstrom', unit: 'score', better: 'lower' } },
  async fetch() {
    const ts = paperTables(await paperHtml(feed)).map(grid).filter(t => t[0]?.includes('OOD Solvent') && t[1]?.[0] === 'Dataset');
    if (ts.length !== 1) throw new Error('OC25 test table changed');
    return checked(ts[0].slice(2).filter(r => r[3] !== '-').map(r => ({ model: r[1], setting: `Training: ${r[0]}`, score: numberCell(r[3]), metrics: {
      forces: numberCell(r[4]), solvent: numberCell(r[5]), ion: numberCell(r[7]), both: numberCell(r[9]), solvation: numberCell(r[11]),
    } })), 4);
  },
} satisfies Leaderboard;
