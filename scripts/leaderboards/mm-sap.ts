// Preserve the published ± terms. The README does not specify their statistical interpretation.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { decimal, resultRows } from '../lib/boards/official-table-columns.ts';

const feed = 'https://raw.githubusercontent.com/YHWmz/MM-SAP/HEAD/README.md';
function pair(cell: string) {
  const fields = cell.split(/\s*±\s*/);
  if (fields.length !== 2) throw new Error('Missing MM-SAP spread');
  return [decimal(fields[0], 100), decimal(fields[1])];
}
const board: Leaderboard = {
  benchmark: 'mm-sap',
  url: 'https://github.com/YHWmz/MM-SAP#leaderboard',
  feed,
  terms: 'The authors publish aggregate scores in the public MM-SAP README without separate terms for the leaderboard.',
  aliases: { 'Qwen-VL-Chat-7b': 'qwen-vl-chat' },
  headline: 'The authors report Total across BasicVisQA, KnowVisQA and BeyondVisQA.',
  parts: { basic: 'BasicVisQA', know: 'KnowVisQA', beyond: 'BeyondVisQA' },
  stats: {
    rank: { name: 'Published rank', unit: 'count', better: 'lower' },
    totalSpread: { name: 'Total (±)', unit: '%', note: 'The authors do not specify the type of spread.' },
    basicSpread: { name: 'BasicVisQA (±)', unit: '%' },
    knowSpread: { name: 'KnowVisQA (±)', unit: '%' },
    beyondSpread: { name: 'BeyondVisQA (±)', unit: '%' },
  },
  async fetch() {
    const data = resultRows(markdownTables(await fetchText(feed)), 'Rank|Models|BasicVisQA|KnowVisQA|BeyondVisQA|Total');
    return checkedRows(data.map(([rank, label, ...cells]) => {
      const [[basic, basicSpread], [know, knowSpread], [beyond, beyondSpread], [score, totalSpread]] = cells.map(pair);
      const model = /^LLaVA-(?:7|13)b$/i.test(label) ? `${label} (snapshot unspecified)` : guardFrontierSnapshot(label);
      return { model, score, metrics: { rank: decimal(rank), basic, know, beyond, basicSpread, knowSpread, beyondSpread, totalSpread } };
    }), 8, 'MM-SAP');
  },
};
export default board;
