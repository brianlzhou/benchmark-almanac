import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { verifiedFigure } from '../lib/boards/verified-ltx-result.ts';
import { parseLtxTablesRaw } from '../lib/boards/pb2-ax11-tables.ts';

const feed = 'https://arxiv.org/html/2503.14734';
const parts = {
  canSort: 'Can Sort', coffee: 'Coffee', pouring: 'Pouring', threading: 'Threading',
  assembly: 'Three Piece Assembly', transport: 'Transport', boxCleanup: 'Box Cleanup',
  drawerCleanup: 'Drawer Cleanup', liftTray: 'Lift Tray',
};

function table(html: string, id: string, digest: string): string[][] {
  const tables = parseLtxTablesRaw(verifiedFigure(html, id, digest));
  if (tables.length !== 1) throw new Error('Unexpected GR00T table ' + id);
  return tables[0].rows;
}

// Section 4.3 selects the best of the last five checkpoints for each simulation test.
// Table 4 is the only table that prints both the nine tasks and their average.
// Table 2 gives conflicting 100-demo figures for the same two policies. Read only
// its BC Transformer column entry, which has no Table 4 counterpart.
export default {
  benchmark: 'dexmimicgen',
  host: 'NVIDIA GR00T N1',
  url: feed + '#A2.T4',
  feed,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Success rate across nine DexMimicGen tasks, using the best of the last five checkpoints. Table 4 reports both task scores and averages. Table 2 differs at 100 demonstrations, so only BC Transformer comes from Table 2.',
  parts,
  stats: {
    demos: { name: 'Training demonstrations per task', unit: 'count' },
    vlm: { name: 'Vision-language model parameters', unit: 'billions' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    const full = table(html, 'A2.T4', '81b12351bcbe4bbb7bae2bac2f37590fd50eb91f5a26ffe4d89bb3340ca66ced');
    const main = table(html, 'S4.T2', '10faa65c504c5fbc53a463acdcb7567b9985eedd096bc81a60245ce510b9351b');
    const start = full.findIndex(row => row[0] === 'DexMimicGen Cross-Embodiment Suite (9 tasks)');
    const tasks = full.slice(start + 1, start + 10);
    const average = full[start + 10];
    if (start < 2 || average[0] !== 'DexMG Average' || average.length !== 7 ||
        Object.values(parts).some((name, i) => tasks[i][0] !== name || tasks[i].length !== 7) ||
        full[0].filter(Boolean).join('|') !== 'Task|Diffusion Policy|GR00T-N1-2B' ||
        main[0][2] !== 'DexMG' || main[1][0] !== 'BC Transformer' || !main[1][2].endsWith('%'))
      throw new Error('Unexpected DexMimicGen labels');
    const rows: LeaderboardRow[] = [];
    for (let col = 1; col <= 6; col++) {
      const label = full[1][col];
      if (!/^(30|100|300) demos$/.test(label)) throw new Error('Missing demonstration count');
      const demos = numberCell(label.split(' ')[0]);
      const metrics: Record<string, number> = { demos };
      Object.keys(parts).forEach((k, i) => { metrics[k] = numberCell(tasks[i][col]); });
      if (col > 3) metrics.vlm = 1.34;
      rows.push({
        model: full[0][col > 3 ? 4 : 1], score: numberCell(average[col]),
        setting: label + ' per task', trials: 100, metrics,
        ...(col > 3 ? { params: 2.2 } : {}),
      });
    }
    rows.push({
      model: main[1][0], score: numberCell(main[1][2].slice(0, -1)),
      setting: '100 demos per task', trials: 100, metrics: { demos: 100 },
    });
    return rows;
  },
} satisfies Leaderboard;
