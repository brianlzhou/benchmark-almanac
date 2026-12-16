// The historical ranking includes configurations without a published cost.
// The coverage columns count debates, not the side-swapped matchups used for ratings.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://raw.githubusercontent.com/lechmazur/debate/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'debate-lech-mazur',
  url: 'https://github.com/lechmazur/debate',
  feed,
  terms: 'The publisher displays results at https://github.com/lechmazur/debate. I could not verify reuse terms. GitHub requests a one-second crawl delay.',
  headline: 'Lech Mazur ranks debaters by Bradley–Terry rating. Each matchup includes two debates with sides reversed. Cost covers one model’s participation in one debate.',
  stats: {
    matchups: { name: 'Matchups', unit: 'count' },
    pricedDebates: { name: 'Debates with complete cost data', unit: 'count' },
    ratedDebates: { name: 'Rated debates in the cost table', unit: 'count' },
  },
  async fetch() {
    const tables = markdownTables(await fetchText(feed));
    const get = (header: string, min: number) => {
      const matches = tables.filter(table => table[0]?.join('|') === header);
      if (matches.length !== 1 || matches[0].length <= min) throw Error('Review debate standings and cost coverage');
      return matches[0].slice(1);
    };
    const rank = get('Rank|Model|BT|Matchups', 75);
    const priced = get('Model|Debate rating|Average cost per debate|Debates with cost / rated', 19);
    const costs = new Map<string, { cost: number; rating: number; pricedDebates: number; ratedDebates: number }>();
    for (const cells of priced) {
      const [name, rating, value, coverage] = cells;
      const amounts = /^(\d+) \/ (\d+)$/.exec(coverage);
      if (cells.length !== 4 || !name || costs.has(name) || !/^\d+(?:\.\d+)?$/.test(rating) ||
          !/^\$\d+(?:\.\d+)?$/.test(value) || !amounts || !+amounts[1] || +amounts[1] > +amounts[2]) {
        throw Error('Review debate cost row');
      }
      costs.set(name, { rating: +rating, cost: +value.slice(1), pricedDebates: +amounts[1], ratedDebates: +amounts[2] });
    }
    const names = new Set<string>();
    const rows = rank.map((cells, i) => {
      const [position, label, rating, count] = cells;
      if (cells.length !== 4 || +position !== i + 1 || !label || names.has(label) ||
          !/^\d+(?:\.\d+)?$/.test(rating) || !/^[1-9]\d*$/.test(count)) throw Error('Invalid debate score');
      names.add(label);
      const price = costs.get(label);
      if (price && (price.rating !== +rating || price.ratedDebates !== 2 * +count)) throw Error('Debate cost and ranking differ');
      const effort = label.match(/ \(([^()]+)\)$/);
      return {
        model: effort ? label.slice(0, -effort[0].length) : label, setting: effort?.[1], score: +rating,
        ...(price ? { cost: price.cost } : {}),
        metrics: {
          matchups: +count,
          ...(price ? { pricedDebates: price.pricedDebates, ratedDebates: price.ratedDebates } : {}),
        },
      };
    });
    if ([...costs.keys()].some(label => !names.has(label))) throw Error('Unknown priced debater');
    return rows;
  },
};
export default board;
