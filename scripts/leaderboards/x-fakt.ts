// The authors report fractional X-FAKT, FRS and KTS scores. The two error columns are mean ± SD.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { decimal, resultRows } from '../lib/boards/official-table-columns.ts';

const feed = 'https://raw.githubusercontent.com/kmrtanmay/X_FaKT/HEAD/README.md';
function errors(cell: string) {
  const fields = cell.split(/\s*±\s*/);
  if (fields.length !== 2) throw new Error('Missing X-FAKT error spread');
  return fields.map(x => decimal(x));
}
const board: Leaderboard = {
  benchmark: 'x-fakt',
  url: 'https://github.com/kmrtanmay/X_FaKT#model-performance-results',
  feed,
  terms: 'The public project README gives aggregate scores without a separate license for its results table.',
  aliases: { 'Phi-3-medium-128k-Inst': 'phi-3-medium-128k-instruct' },
  headline: 'The authors report the cross-lingual factual knowledge transferability score (X-FAKT) on a 0 to 1 scale.',
  stats: {
    associative: { name: 'Associative errors, mean', unit: 'count', better: 'lower' },
    associativeSd: { name: 'Associative errors, standard deviation', unit: 'count' },
    nonAssociative: { name: 'Non-associative errors, mean', unit: 'count', better: 'lower' },
    nonAssociativeSd: { name: 'Non-associative errors, standard deviation', unit: 'count' },
    tStat: { name: 't-statistic', unit: 'score' },
    pValue: { name: 'p-value', unit: 'score' },
    pThreshold: { name: 'p-value below', unit: 'score', note: 'The reported p-value is strictly less than this threshold.' },
    frs: { name: 'Factual Recall Score', unit: 'score', better: 'higher' },
    kts: { name: 'Knowledge Transferability Score', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const data = resultRows(markdownTables(await fetchText(feed)), 'Model|Associative|Non-associative|t-stat|p-value|FRS|KTS|X-FAKT');
    return checkedRows(data.map(([model, a, b, t, p, f, k, x]) => {
      const [associative, associativeSd] = errors(a);
      const [nonAssociative, nonAssociativeSd] = errors(b);
      const metrics: Record<string, number> = { associative, associativeSd, nonAssociative, nonAssociativeSd,
        tStat: decimal(t), frs: decimal(f, 1), kts: decimal(k, 1) };
      if (p.startsWith('<')) metrics.pThreshold = decimal(p.slice(1).trim(), 1);
      else metrics.pValue = decimal(p, 1);
      return { model, score: decimal(x, 1), metrics };
    }), 14, 'X-FAKT');
  },
};
export default board;
