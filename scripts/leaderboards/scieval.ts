import type { Leaderboard } from './types.ts';
import { headlineRows, fetchFlagshipPaper } from '../lib/boards/flagship-paper.ts';
const FEED = 'https://arxiv.org/html/2308.13149';
const board: Leaderboard = {
  benchmark: 'scieval', url: 'https://arxiv.org/abs/2308.13149', feed: FEED, static: 'paper',
  headline: 'Static-data average accuracy',
  terms: 'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  parts: { biology: {name:'Biology',unit:'%'}, chemistry:{name:'Chemistry',unit:'%'}, physics:{name:'Physics',unit:'%'} },
  async fetch() {
    return headlineRows(await fetchFlagshipPaper(FEED), { header: /Model\|Static Data[\s\S]*Chemistry\(DD\)/, score:4, start:2,
      setting:'Answer-only', metrics:{biology:1,chemistry:2,physics:3}, min:13,
      rename:name=> /^(?:GPT-4|GPT-3.5-turbo)$/.test(name) ? `${name} (snapshot unspecified)` : name });
  },
};
export default board;
