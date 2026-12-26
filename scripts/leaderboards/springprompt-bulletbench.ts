// Only Lightning 10+1 is the headline. The other clocks cover different settings, providers and dates.
import type { Leaderboard } from './types.ts';
import { today } from '../lib/util.ts';
import { agrees, check, download, join, number, row, source, stats, study, table, zero, type Fields, type Measure } from '../lib/boards/spring-prompt.ts';

export const fields: Fields = {
  ladder_elo: ['score', 'ladder Elo', 'ladder Elo', 'higher', 'range'],
  median_latency_ms: ['medianLatencyMs', 'median move time', 'milliseconds', 'lower'],
  time_loss_rate: ['lostOnTime', 'games lost on time', '% of games', 'lower'],
  invalid_move_rate: ['invalidMoves', 'invalid moves', '% of moves', 'lower'],
  cost_per_game: ['cost', 'cost per game', 'US dollars', 'lower'],
};

const clocks = ['10p1', '60', '180p2'];
const names = ['Lightning 10+1', 'Bullet 60s', 'Blitz 3+2'];
const schema = Object.fromEntries(clocks.map((c, i) => [c, { title: 'BulletBench ' + names[i], fields }]));
const measures: Measure[] = [
  ['score', 'Ladder Elo', 'Rating against the fixed Stockfish opponents at this clock.', 'elo', 'higher', 'score'],
  ['scoreLow', 'Lower bound', 'Lower end of the 95% rating interval.', 'elo', null],
  ['scoreHigh', 'Upper bound', 'Upper end of the 95% rating interval.', 'elo', null],
  ['medianLatencyMs', 'Median move time', 'Median time per move.', 'ms', 'lower'],
  ['lostOnTime', 'Lost on time', 'Percentage of games lost on time.', '%', 'lower'],
  ['invalidMoves', 'Invalid moves', 'Percentage of moves that were invalid.', '%', 'lower'],
  ['cost', 'Cost per game', 'Published US dollars per game. A zero does not establish free access.', 'USD', null],
  ['slowest10Pct', '90th percentile move time', 'The public leaderboard reports this timing for some observations.', 'seconds', 'lower'],
  ['games', 'Games', 'Games at this clock where the leaderboard gives a count.', 'count', null],
];
async function capture(resolve: (name: string) => string | undefined, retrieved: string) {
  const { scopes, release } = await download(board, 'bulletbench', schema,
    'Lightning 10+1 ladder Elo measures results against Stockfish. The other clocks have their own observations and dates.');
  const byClock = clocks.map(c => new Map(scopes[c].groups.map(g => [g.slug + '/' + g.label, g.v.score])));
  for (const [i, clock] of clocks.entries()) {
    const others = [0, 1, 2].filter(j => j !== i);
    const header = ['#', 'Model', names[i] + ' · 95% range ladder Elo, higher is better',
      ...others.map(j => names[j] + ' ladder Elo'), 'Move time seconds', 'Lost on time % of games', 'Cost per game US dollars',
      'Slowest 10% of moves seconds, 90th percentile', 'Games at this clock'].join('|');
    const url = board.url + (i ? '?metric=' + clock + '.ladder_elo&' : '?') + 'settings=all';
    const grid = await table(url, header);
    // A second table ranks a subset of decision models again. It has no new observations.
    const rows = join(grid, scopes[clock]);
    check(byClock[i].size === rows.length, 'duplicate configuration at ' + clock);
    let counts = 0;
    for (const { g, cells } of rows) {
      const v = g.v;
      check(cells.length === 10 && agrees(cells[5].replace(/ s$/, ''), v.medianLatencyMs / 1000) &&
        agrees(cells[6], v.lostOnTime) && agrees(cells[7], v.cost), 'clock timing or price for ' + g.label);
      for (const [k, j] of others.entries()) {
        const rating = byClock[j].get(g.slug + '/' + g.label);
        check(agrees(cells[3 + k], rating), 'cross-clock rating for ' + g.label);
        if (!i && rating !== undefined) v[j === 1 ? 'bullet60s' : 'blitz3plus2'] = rating;
      }
      const p90 = number(cells[8], ' s'), games = number(cells[9]);
      check((games === undefined) === (p90 === undefined), 'partial move distribution');
      if (games !== undefined && p90 !== undefined) {
        check(Number.isInteger(games) && games >= 8 && games <= (i === 2 ? 8 : 12) && p90 >= 0, 'clock sample');
        v.slowest10Pct = p90;
        v.games = games;
        counts++;
      }
    }
    check(counts >= [40, 58, 19][i], 'lost published game counts at ' + clock);
  }
  const rows = scopes['10p1'].groups.map(g => {
    g.v.moveTime = g.v.medianLatencyMs / 1000;
    return row(g);
  });
  const tables = [1, 2].map(i => study(board, release, retrieved, i === 1 ? 'spring-bullet-60s' : 'spring-blitz-3-2',
    names[i] + ' ladder results', 'Each row covers one configuration at this clock. The date and provider apply only to this clock.',
    measures, scopes[clocks[i]].groups, resolve));
  return { rows, tables: { [board.benchmark]: tables } };
}

const board: Leaderboard = {
  ...source('bulletbench'),
  chart: {
    title: 'Lightning: strength against cost',
    x: { key: 'cost', label: 'Cost per game', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Lightning 10+1 ladder Elo', better: 'higher' },
    note: 'Lightning 10+1 ladder Elo against US dollar cost per game.',
  },
  parts: {
    bullet60s: { name: 'Bullet 60s', group: 'Time control', note: 'See the Bullet table for the test date and provider.' },
    blitz3plus2: { name: 'Blitz 3+2', group: 'Time control', note: 'See the Blitz table for the test date and provider.' },
  },
  stats: {
    ...stats(fields), reportedZeroCost: zero,
    moveTime: { name: 'Median move time in seconds', unit: 'seconds', better: 'lower' },
    slowest10Pct: { name: '90th percentile move time', unit: 'seconds', better: 'lower' },
    games: { name: 'Games at this clock', unit: 'count' },
  },
  fetchWithTables: capture,
  async fetch() { return (await capture(() => undefined, today())).rows; },
};
export default board;
