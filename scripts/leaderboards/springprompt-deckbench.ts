import type { Leaderboard } from './types.ts';
import { agrees, check, download, join, number, row, source, stats, table, zero, type Fields } from '../lib/boards/spring-prompt.ts';

export const fields: Fields = {
  rating: ['score', 'deck rating', 'rating', 'higher', 'range'],
  presentable_rate: ['presentableDecks', 'presentable decks', '% of tasks', 'higher'],
  accurate_rate: ['accurateDecks', 'accurate decks', '% of tasks', 'higher'],
  layout_clean_rate: ['cleanLayout', 'clean layout', '% of tasks', 'higher'],
  design_quality: ['designQuality', 'design quality', '% of the maximum', 'higher'],
  win_rate: ['winRate', 'head-to-head win rate', '% of comparisons', 'higher'],
  cost_per_deck: ['cost', 'cost per deck', 'US dollars', 'lower'],
  seconds_per_deck: ['secondsPerDeck', 'time per deck', 'seconds', 'lower'],
  tokens_per_deck: ['tokens', 'output tokens per deck', 'tokens', 'lower', 'optional'],
  'fail.layout': ['layoutDefects', 'layout defects', '% of tasks', 'lower'],
  'fail.draft': ['draftFigure', 'draft figure quoted', '% of tasks', 'lower'],
  'fail.numbers': ['unsupportedNumbers', 'unsupported numbers', '% of tasks', 'lower'],
  'fail.findings': ['missingFindings', 'findings missing', '% of tasks', 'lower'],
  'fail.recommendation': ['wrongRecommendation', 'recommendation late or wrong', '% of tasks', 'lower'],
  'fail.caveats': ['droppedCaveat', 'caveat dropped', '% of tasks', 'lower'],
  'fail.misleading': ['misleadingMetric', 'misleading metric used', '% of tasks', 'lower'],
  'fail.claims': ['unsupportedClaims', 'unsupported claims', '% of tasks', 'lower'],
  'fail.design': ['slidesNeedingWork', 'slides needing work', '% of tasks', 'lower'],
};

const schema = { '': { title: 'DeckBench', fields } };
const header = '#|Model|Deck rating · 95% range rating, higher is better|Presentable decks % of tasks|Accurate decks % of tasks|' +
  'Design quality % of the maximum|Cost per deck US dollars|Cost per presentable deck US dollars';

const board: Leaderboard = {
  ...source('deckbench'),
  chart: {
    title: 'Deck rating against cost',
    x: { key: 'cost', label: 'Cost per deck', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Deck rating', better: 'higher' },
    note: 'Pairwise deck rating against US dollar cost per deck.',
  },
  stats: {
    ...stats(fields), reportedZeroCost: zero,
    presentableCount: { name: 'Presentable decks out of six', unit: 'count', better: 'higher' },
    accurateCount: { name: 'Accurate decks out of six', unit: 'count', better: 'higher' },
    costPerPresentable: { name: 'Cost per presentable deck', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    const { scopes } = await download(board, 'deckbench', schema,
      'Spring Prompt compares decks on six tasks. A panel of three models decides each comparison by majority vote.');
    const matched = join(await table(board.url + '?settings=all', header), scopes['']);
    let prices = 0;
    const rows = matched.map(({ g, cells }) => {
      const v = g.v;
      check(cells.length === 8 && agrees(cells[5], v.designQuality) && agrees(cells[6], v.cost), 'deck cost or design');
      for (const [i, key] of ['presentable', 'accurate'].entries()) {
        const m = cells[3 + i].match(/^([\d.]+%) (\d+) of 6$/);
        const rate = v[key + 'Decks'];
        check(m && agrees(m[1], rate) && Math.abs(+m[2] * 100 / 6 - rate) < 0.0051, 'deck count');
        v[key + 'Count'] = +m[2];
      }
      const price = number(cells[7]);
      if (price !== undefined) {
        check(price > 0 && v.presentableCount > 0, 'invalid cost per presentable deck');
        v.costPerPresentable = price;
        prices++;
      }
      // The earlier bare MiniMax key belongs to the November result.
      return row(g, '2026-11-04');
    });
    check(prices >= 14 && rows.filter(r => r.tokens).length >= 25, 'lost deck prices or token counts');
    return rows;
  },
};
export default board;
