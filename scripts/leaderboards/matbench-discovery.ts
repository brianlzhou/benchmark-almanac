// The Discovery task has its own 66-row F1 table. The landing page combines several
// tasks into a different composite score and initially renders only 25 rows.
import type { Leaderboard } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://matbench-discovery.materialsproject.org/benchmarks/discovery';
const board: Leaderboard = {
  benchmark: 'matbench-discovery', url, feed: url,
  terms: 'The Materials Project publishes Matbench Discovery results on its public task page, with no robots.txt restriction.',
  headline: 'F1 for stable crystal discovery on the unique prototypes test set. The date is when the board added the model.',
  stats: {
    acc: { name: 'Accuracy', unit: 'score', better: 'higher' },
    daf: { name: 'Discovery acceleration factor', unit: 'score', better: 'higher' },
    precision: { name: 'Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Recall', unit: 'score', better: 'higher' },
    mae: { name: 'Mean absolute error', unit: 'score', better: 'lower', note: 'Energy error in electronvolts per atom.' },
    r2: { name: 'R²', unit: 'score', better: 'higher' },
    rmse: { name: 'Root mean square error', unit: 'score', better: 'lower', note: 'Energy error in electronvolts per atom.' },
    informed: { name: 'Test set disclosure', unit: 'count', note: 'A 1 means the board flags that the Discovery test set informed development. A 0 means the flag is absent.' },
  },
  async fetch() {
    const html = await fetchText(url);
    const summary = text(html);
    const count = summary.match(/(\d+) of (\d+) eligible models/);
    if (!count || count[1] !== count[2] || !summary.includes('Sorted by F1 (descending)') ||
        !summary.includes('Discovery: Unique Prototypes')) throw new Error('Matbench Discovery: ranking or filter changed');
    const [head, ...body] = tables(html.replace(/data-col="[^"]*"/g, ''))[0] ?? [];
    const cols = head?.slice(0, 10).map((c) => c.text.replace(/\s+/g, '')).join('|');
    if (body.length !== +count[2] || cols !== '#|Model|Acc|F1↑|DAF|Prec|Recall|MAE|R2|RMSE') {
      throw new Error('Matbench Discovery: incomplete F1 table or changed columns');
    }
    const rows = body.map((cells) => {
      const label = cells[1].html.match(/<a[^>]+href="(\/models\/[^"#]+)"[^>]*>(.*?)<\/a>/s);
      const date = cells[10].text;
      const [acc, score, daf, precision, recall, mae, r2, rmse] = cells.slice(2, 10).map((c) => {
        const value = c.text.replace('−', '-');
        if (!value || !Number.isFinite(+value)) throw new Error('Matbench Discovery: invalid number ' + value);
        return +value;
      });
      if (!label || !/^\d{4}-\d\d-\d\d$/.test(date) || [acc, score, precision, recall].some((n) => n < 0 || n > 1) ||
          Math.abs(score - 2 * precision * recall / (precision + recall)) > 0.002 || Math.min(daf, mae, rmse) < 0 || r2 > 1) {
        throw new Error('Matbench Discovery: invalid record for ' + cells[1].text);
      }
      const informed = Number(cells[3].html.includes('Discovery test set informed'));
      return { model: text(label[2]), link: new URL(label[1], url).href, date, score,
        metrics: { acc, daf, precision, recall, mae, r2, rmse, informed } };
    });
    return verifyRows(rows, 60, 'Matbench Discovery');
  },
};
export default board;
