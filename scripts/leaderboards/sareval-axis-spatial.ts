// Axis Spatial scores a selected harder multiple-choice subset. The authors' complete suite has other task types.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import index from './spatial-agent-index-2.ts';

const url = 'https://www.axisspatial.com/arena/evaluations/sareval';
function amount(s: string) {
  const m = /^\$?(\d+(?:\.\d+)?)([kMs]?)$/.exec(s);
  if (!m) throw new Error('Unexpected SAREval number: ' + s);
  return Number(m[1]) * (m[2] === 'k' ? 1e3 : m[2] === 'M' ? 1e6 : 1);
}
const board: Leaderboard = {
  benchmark: 'sareval-axis-spatial', url, feed: url, host: 'Axis Spatial', aliases: index.aliases,
  terms: 'Axis Spatial allows reuse with attribution and a link to the score page. https://www.axisspatial.com/arena/methodology/data-policy',
  stats: {
    latency: { name: 'Time per question', unit: 'seconds', better: 'lower' },
    uncachedInput: { name: 'Uncached input', unit: 'tokens' }, cachedInput: { name: 'Cached input', unit: 'tokens' },
    output: { name: 'Output including reasoning', unit: 'tokens' }, totalTokens: { name: 'Total tokens', unit: 'tokens' },
    uncachedCost: { name: 'Uncached input cost', unit: 'usd' }, cachedCost: { name: 'Cached input cost', unit: 'usd' },
    outputCost: { name: 'Output cost', unit: 'usd' }, otherCost: { name: 'Cost without a token breakdown', unit: 'usd' },
  },
  exactMetrics: ['uncachedCost','cachedCost','outputCost','otherCost'],
  async fetch() {
    const all = tables(await fetchText(url));
    const find = (header: string) => {
      const matches = all.filter(t => t[0]?.map(c => c.text).join('|') === header);
      if (matches.length !== 1 || matches[0].length < 10) throw new Error('Missing SAREval table: ' + header);
      const data = matches[0].slice(1);
      const rows = new Map(data.map(r => [r[0].text, r.map(c => c.text)]));
      if (data.length !== rows.size) throw new Error('Duplicate SAREval entries');
      return rows;
    };
    const score = find('Model|SAREval score');
    const tokens = find('Model|Developer|Uncached input|Cached input|Output (reasoning included)|Total');
    const cost = find('Model|Developer|Uncached input|Cached input|Output|Not split by token type|Total');
    const timing = find('Model|Developer|Time per question (s)');
    if ([cost, tokens, timing].some(t => t.size !== score.size)) throw new Error('SAREval row counts differ');
    return Array.from(score, ([key, row]) => {
      const name = /^(.+) \(([^()]+)\)$/.exec(key);
      const t = tokens.get(key), c = cost.get(key), d = timing.get(key);
      if (!name || !t || !c || !d || c[1] !== t[1] || t[1] !== d[1] || amount(row[1]) > 100)
        throw new Error('Invalid SAREval entry: ' + key);
      return { model: name[1], setting: name[2], score: amount(row[1]), cost: amount(c[6]), tokens: amount(t[4]),
        metrics: { latency: amount(d[2]), uncachedInput: amount(t[2]), ...(t[3] === 'No data' ? {} : { cachedInput: amount(t[3]) }),
          output: amount(t[4]), totalTokens: amount(t[5]), uncachedCost: amount(c[2]),
          cachedCost: amount(c[3]), outputCost: amount(c[4]), otherCost: amount(c[5]) } };
    });
  },
};
export default board;
