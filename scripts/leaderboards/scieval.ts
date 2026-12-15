import type { Leaderboard } from './types.ts';
import { headlineRows, fetchFlagshipPaper } from '../lib/boards/flagship-paper.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
const FEED = 'https://arxiv.org/html/2308.13149';
const board: Leaderboard = {
  benchmark: 'scieval', url: 'https://arxiv.org/abs/2308.13149', feed: FEED, static: 'paper',
  headline: 'Static-data average accuracy',
  terms: 'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  parts: { biology: {name:'Biology',unit:'%'}, chemistry:{name:'Chemistry',unit:'%'}, physics:{name:'Physics',unit:'%'} },
  async fetch() {
    const html = await fetchFlagshipPaper(FEED);
    const rows = headlineRows(html, { header: /Model\|Static Data[\s\S]*Chemistry\(DD\)/, score:4, start:2,
      setting:'Answer-only', metrics:{biology:1,chemistry:2,physics:3}, min:13,
      rename:name=> /^(?:GPT-4|GPT-3.5-turbo)$/.test(name) ? `${name} (snapshot unspecified)` : name });
    const table = paperTables(html).map(grid).find(t =>
      t[0]?.join('|') === 'Model|Creator|#Parameters|Access|SD|DD|ED');
    if (!table) throw new Error('SciEval model sizes missing');
    const sizes = new Map<string, number>();
    for (const [family, , values, , sd] of table.slice(1)) {
      if (sd !== '✔' || values === 'undisclosed') continue;
      for (const size of values.split(/\s*,\s*/)) {
        // Table 4 spells each disclosed variant exactly as the Table 3 family, a hyphen and size.
        const key = family + '-' + size;
        if (!/^\d+(?:\.\d+)?B$/.test(size) || sizes.has(key) || !rows.some(r => r.model === key)) {
          throw new Error('Unexpected SciEval model size ' + key);
        }
        sizes.set(key, Number(size.slice(0, -1)));
      }
    }
    if (sizes.size !== 9) throw new Error('SciEval disclosed size count changed');
    return rows.map(r => sizes.has(r.model) ? { ...r, params: sizes.get(r.model)! } : r);
  },
};
export default board;
