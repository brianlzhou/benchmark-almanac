// The subsequent glyph-controlled comparison evaluates AnyText. It is not a LeX-Bench result.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { decimal, resultRows } from '../lib/boards/official-table-columns.ts';

const feed = 'https://zhaoshitian.github.io/lexart/';
const board: Leaderboard = {
  benchmark: 'lex-bench-2025',
  url: feed + '#results', feed,
  terms: 'The authors publish aggregate scores in the Model Performance Comparison on the public LeX-Art site.',
  headline: 'Pairwise Normalized Edit Distance (PNED) on LeX-Bench, with lower values indicating more accurate text rendering.',
  stats: {
    recall: { name: 'Recall', unit: 'score', better: 'higher', note: 'The authors report recall on a 0 to 1 scale.' },
    aesthetic: { name: 'Aesthetic', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const block = html.split('Model Performance Comparison')[1]?.split('Comparison with Glyph-Controlled Models')[0];
    if (!block?.includes('our proposed LeX-Bench')) throw new Error('Missing LeX-Bench comparison');
    const data = tables(block).map(t => t.map(r => r.map(c => c.text)));
    const runs = resultRows(data, 'Model|LeX-Enhancer|PNED ↓|Recall ↑|Aesthetic ↑');
    return checkedRows(runs.map(([model, enabled, pned, rec, aes]) => {
      if (!['✓', '✗'].includes(enabled)) throw new Error('Unknown LeX-Enhancer setting');
      const setting = enabled === '✓' ? 'With LeX-Enhancer' : 'Without LeX-Enhancer';
      return { model, setting, score: decimal(pned), metrics: { recall: decimal(rec, 1), aesthetic: decimal(aes) } };
    }), 8, 'LeX-Bench');
  },
};
export default board;
