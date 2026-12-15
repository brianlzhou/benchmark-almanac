import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://raw.githubusercontent.com/pfnet-research/chainer-formulanet/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'holstep', static: 'paper', feed, url: 'https://github.com/pfnet-research/chainer-formulanet#results',
  host: 'Preferred Networks', terms: 'The maintainers publish their own test evaluations in the Chainer FormulaNet README.',
  headline: 'Classification accuracy on the HolStep test set. The conditional model also receives the conjecture.',
  stats: {
    ...Object.fromEntries([0, 1, 2, 3, 4].map(n => ['conditionalSteps' + n, {
      name: 'Conditional accuracy with ' + n + (n === 1 ? ' update' : ' updates'), unit: '%', better: 'higher' as const,
      note: 'Chainer implementation, conditional premise-selection comparison.',
    }])),
    precision: { name: 'Positive-class precision', unit: 'score', better: 'higher' },
    recall: { name: 'Positive-class recall', unit: 'score', better: 'higher' },
    fBeta: { name: 'Positive-class F-beta', unit: 'score', better: 'higher' },
    negative: { name: 'Negative examples', unit: 'count' },
    positive: { name: 'Positive examples', unit: 'count' },
  },
  async fetch() {
    const md = await fetchText(feed);
    const section = md.split('### Classification accuracy on the test set of our approach versus baseline methods on HolStep')[1]?.split('###')[0];
    const table = markdownTables(section ?? '')[0];
    if (table?.length !== 3 || table[0].slice(-2).join('|') !== 'Formulanet-basic (ours)|Formulanet (ours)') {
      throw new Error('Missing Chainer HolStep test results');
    }
    // The second step-count table is the Chainer team's own experiment.
    const grid = markdownTables(md.split('Results of our experiment:')[1]?.split('##')[0] ?? '')[0];
    if (grid?.length !== 3 || grid[0].join('|') !== 'Number of steps|0|1|2|3|4') {
      throw new Error('Missing HolStep conditional results');
    }
    const rows: LeaderboardRow[] = [];
    for (const setting of ['Unconditional', 'Conditional']) {
      const line = table.find(r => r[0] === setting);
      if (!line || line.length !== 7) throw new Error('Missing HolStep protocol');
      for (const [i, model] of ['FormulaNet-basic', 'FormulaNet'].entries()) {
        const v = line[5 + i];
        if (!/^\d+\.\d+$/.test(v)) throw new Error('Invalid HolStep test accuracy');
        const row: LeaderboardRow = { model, setting: 'Chainer, ' + setting, score: Number(v) };
        if (setting === 'Conditional') {
          const matches = grid.slice(1).filter(r => r[0].trim() === model);
          if (matches.length !== 1 || matches[0].length !== 6 || matches[0][5] !== v) {
            throw new Error('Changed conditional comparison for ' + model);
          }
          row.metrics = Object.fromEntries(matches[0].slice(1).map((x, j) => {
            if (!/^\d+\.\d+$/.test(x) || +x > 100) throw new Error('Invalid conditional accuracy');
            return ['conditionalSteps' + grid[0][j + 1], +x];
          }));
        }
        rows.push(row);
      }
    }
    // This separately distributed checkpoint has its own complete test log, before the comparison table.
    const log = md.split('### Testing')[1]?.split('## Results')[0];
    const m = log?.match(/accuracy: (0\.\d+)\s+precision: (0\.\d+)\s+recall: (0\.\d+)\s+F beta score: (0\.\d+)\s+support: \[(\d+) (\d+)\]/);
    if (!m || !log.includes('formulanet-basic-unconditional-3steps.npz --dataset db/test.h5') ||
        m[5] !== '98015' || m[6] !== '98015') throw new Error('Changed HolStep checkpoint or test support');
    rows.push({ model: 'FormulaNet-basic', setting: 'Chainer, unconditional, released 3-step checkpoint',
      score: +m[1] * 100, metrics: { precision: +m[2], recall: +m[3], fBeta: +m[4], negative: +m[5], positive: +m[6] } });
    return rows;
  },
};
export default board;
