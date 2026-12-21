// Table 1 in v3 publishes Reasonable as a separate column. The other five
// measurements for all twelve models agree with the earlier six-column table.
import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const url = 'https://arxiv.org/html/2608.04570v3';
const board: Leaderboard = {
  benchmark: 'miragebench', static: 'paper', url, feed: url, terms: PAPER_TERMS,
  headline: 'The authors renamed MirageBench to PMOI Bench in version 2. Table 1 reports the share of claims classified as stereotyped or fabricated.',
  stats: {
    claims: { name: 'Claims', unit: 'count' },
    grounded: { name: 'Grounded rate', unit: '%', better: 'higher' },
    stereotype: { name: 'Stereotype rate', unit: '%', better: 'lower' },
    fabrication: { name: 'Fabrication rate', unit: '%', better: 'lower' },
    reasonable: { name: 'Reasonable inference rate', unit: '%' },
  },
  async fetch() {
    const tables = paperTables(await paperHtml(url)).map(grid)
      .filter(t => t[0]?.join('|') === 'Model|Claims|Grnd|Reas|Ster|Fab|OI%');
    if (tables.length !== 1 || createHash('sha256').update(JSON.stringify(tables[0])).digest('hex') !==
        '871bd2fbc36e15eaa82ea34c904bf9704d07d4e542851ea242c383ff1a357532') {
      throw new Error('MirageBench: review the model claims table');
    }
    const rows = tables[0].slice(1).filter(c => c[0] !== 'Mean').map(c => ({
      model: c[0], score: Number(c[6]), metrics: {
        claims: Number(c[1].replace(/,/g, '')), grounded: Number(c[2]),
        stereotype: Number(c[4]), fabrication: Number(c[5]), reasonable: Number(c[3]),
      },
    }));
    return checked(rows, 12);
  },
};
export default board;
