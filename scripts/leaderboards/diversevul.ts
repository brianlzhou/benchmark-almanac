// DiverseVul evaluates source code vulnerability detection across 18,945 vulnerable C/C++ functions from real projects.
// Reads Table 6 from the DiverseVul arXiv HTML paper, using F1 (%) on unseen projects as headline with precision, recall, accuracy, FPR, and random-split F1 in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2304.00409';

const board: Leaderboard = {
  benchmark: 'diversevul',
  url: 'https://arxiv.org/abs/2304.00409',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Unseen-project test F1 (%) from Table 6, with the unseen-project and random-split measures in stats and parameter counts from Table 2.',
  stats: {
    unseenAcc: { name: 'Unseen projects accuracy', unit: '%', better: 'higher' },
    unseenPrec: { name: 'Unseen projects precision', unit: '%', better: 'higher' },
    unseenRecall: { name: 'Unseen projects recall', unit: '%', better: 'higher' },
    unseenFpr: { name: 'Unseen projects FPR', unit: '%', better: 'lower' },
    randomAcc: { name: 'Random split accuracy', unit: '%', better: 'higher' },
    randomPrec: { name: 'Random split precision', unit: '%', better: 'higher' },
    randomRecall: { name: 'Random split recall', unit: '%', better: 'higher' },
    randomFpr: { name: 'Random split FPR', unit: '%', better: 'lower' },
    randomF1: { name: 'Random split F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid);
    const sizes = tables.find((t) => t[0]?.[1] === 'Model Architecture' && t[0][2] === '# Parameters');
    if (!sizes) throw new Error('DiverseVul Table 2 missing');
    const table = tables.find((t) => t[0]?.[0] === 'Model Arch' && t[1]?.some((c) => /Unseen Projects/i.test(c)));
    if (!table) throw new Error('DiverseVul Table 6 missing');
    if (table[0][7] !== 'Train on Random Samples' || table[1][7] !== 'Test on Random Samples (%)' ||
        table[2].slice(7, 12).join() !== 'Acc,Prec,Recall,F1,FPR') throw new Error('DiverseVul: random split columns changed');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(3)) {
      const model = r[0]?.trim();
      const setting = r[1]?.trim() || undefined;
      const f1 = num(r[5]);
      if (!model || f1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const acc = num(r[2]); if (acc !== undefined) metrics.unseenAcc = acc;
      const prec = num(r[3]); if (prec !== undefined) metrics.unseenPrec = prec;
      const rec = num(r[4]); if (rec !== undefined) metrics.unseenRecall = rec;
      const fpr = num(r[6]); if (fpr !== undefined) metrics.unseenFpr = fpr;
      const rf1 = num(r[10]); if (rf1 !== undefined) metrics.randomF1 = rf1;
      for (const [key, i] of [['randomAcc', 7], ['randomPrec', 8], ['randomRecall', 9], ['randomFpr', 11]] as const) {
        const value = num(r[i]);
        if (value !== undefined) metrics[key] = value;
      }
      const sizeRows = sizes.slice(1).filter((row) => row[1] === model);
      const match = sizeRows[0]?.[2].match(/^(\d+(?:\.\d+)?)M$/);
      if (!match || sizeRows.length !== 1) throw new Error('DiverseVul: check parameter size for ' + model);
      rows.push({ model, setting, score: f1, metrics, params: Number(match[1]) / 1000 });
    }
    return checked(rows, 10);
  },
};

export default board;
