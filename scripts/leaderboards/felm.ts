// The makers' segment-level leaderboard reports best scores, without a method or snapshot for each row.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { percent, guardRepoSnapshot } from '../lib/boards/repo-results.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://hkust-nlp.github.io/felm/';
const board: Leaderboard = {
  benchmark: 'felm',
  url: feed,
  feed,
  terms: 'The FELM team publishes its public leaderboard on GitHub Pages. The README lists MIT for the work and CC BY-NC-SA 4.0 for the dataset.',
  headline: 'The FELM leaderboard reports segment-level F1 for factual error detection. The authors report the highest scores per model.',
  stats: { balancedAccuracy: { name: 'Balanced accuracy', unit: '%', better: 'higher' } },
  async fetch() {
    const body = await fetchText(feed);
    const table = tables(body).find(t => t[0]?.map(c => c.text).join('|') === 'Ranking|Model|F1 Score|Balanced Accuracy');
    if (!table || !body.includes('Leaderboard on FELM')) throw new Error('FELM table missing');
    const rows = table.slice(1).map(row => {
      if (row.length !== 4) throw new Error('FELM header drift');
      const [, name, f1, balanced] = row.map(c => c.text);
      return { model: guardRepoSnapshot(name), score: percent(f1), metrics: { balancedAccuracy: percent(balanced) } };
    });
    return checkedRows(rows, 3, 'FELM');
  },
};
export default board;
