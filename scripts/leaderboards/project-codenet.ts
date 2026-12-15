import type { Leaderboard } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2105.12655';
export default {
  benchmark: 'project-codenet', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'C++1000 code classification accuracy. The paper reports four separate classification datasets and no suite aggregate.',
  parts: { java: 'Java250 classification', python: 'Python800 classification', cpp1400: 'C++1400 classification' },
  stats: Object.fromEntries(['Java250', 'Python800', 'C++1000', 'C++1400'].flatMap((label, i) => {
    const key = ['java', 'python', 'cpp1000', 'cpp1400'][i];
    return [
      [key + 'EpochSeconds', { name: label + ' training time per epoch', unit: 'seconds', note: 'MLP uses one V100. CNN uses four V100s.' }],
      [key + 'TokenTypes', { name: label + ' token types', unit: 'count' }],
    ];
  })),
  async fetch() {
    const html = await paperHtml(feed);
    const ts = paperTables(html).map(grid).filter(t => t[0]?.join('|') === '|Java250|Python800|C++1000|C++1400' && t.some(r => r[0] === 'C-BERT'));
    if (ts.length !== 1) throw new Error('CodeNet classification table changed');
    const mean = (s: string) => {
      const match = s.match(/^(\d+(?:\.\d+)?)(?:\\pm.*)?$/);
      if (!match) throw new Error(`Invalid CodeNet accuracy ${s}`);
      return Number(match[1]);
    };
    const rows = checked(ts[0].slice(1).filter(r => r[3] !== 'N/A').map(r => ({ model: r[0], score: mean(r[3]), metrics: {
      java: mean(r[1]), python: mean(r[2]), cpp1400: mean(r[4]),
    } })), 7);
    // Tables 8 and 9 cover classification only. Tables 15 and 16 are similarity experiments.
    for (const [tableId, model] of [['S8.T8.2', 'MLP w/ bag of tokens'], ['S8.T9.2', 'CNN w/ token sequence']]) {
      const start = html.indexOf('<table id="' + tableId + '"');
      const end = html.indexOf('</table>', start);
      if (start < 0 || end < start) throw new Error('Missing CodeNet classification details');
      const [detail] = paperTables(html.slice(start, end + 8)).map(grid);
      const row = rows.find(r => r.model === model);
      if (!row?.metrics || detail?.length !== 6 || detail[0]?.join('|') !== 'Benchmark|Accuracy|Number|Run time|Number' ||
          detail[1]?.join('|') !== 'dataset|%%|epochs|sec/epoch|tokens') throw new Error('CodeNet columns changed');
      for (const [i, [dataset, accuracy, , seconds, types]] of detail.slice(2).entries()) {
        const key = ['java', 'python', 'cpp1000', 'cpp1400'][i];
        if (dataset !== ts[0][0][i + 1] || mean(accuracy) !== (key === 'cpp1000' ? row.score : row.metrics[key]) ||
            !/^\d+$/.test(seconds) || !/^\d+$/.test(types)) throw new Error('CodeNet training row mismatch');
        row.metrics[key + 'EpochSeconds'] = Number(seconds);
        row.metrics[key + 'TokenTypes'] = Number(types);
      }
    }
    return rows;
  },
} satisfies Leaderboard;
