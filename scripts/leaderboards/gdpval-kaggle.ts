import type { Leaderboard, LeaderboardRow } from './types.ts';
import { kaggleFeed, KAGGLE_TERMS } from './kaggle-game-arena.ts';
import { checkKaggleRun, configuredRows, numberAt, requireKaggle } from '../lib/boards/kaggle-configurations.ts';
import { fetchJson } from '../lib/util.ts';

const feed = kaggleFeed('kaggle', 'gdpval-kaggle');

// The displayed configurations do not form a closed tournament. Keep the host's
// Elo, asymmetric bounds and outcome counts without reconstructing the ratings.
export function readGdpvalKaggle(data: unknown): LeaderboardRow[] {
  return configuredRows(data, 13).map(({ model, setting, cells }) => {
    requireKaggle(cells.size === 4, 'GDPval metric set changed');
    checkKaggleRun(cells.values());
    const elo = numberAt(cells.get('Elo'), 'elo-computed', 'rawValues');
    const ci = elo.unevenConfidenceInterval;
    requireKaggle(ci && elo.hasUnevenConfidenceInterval && !elo.hasConfidenceInterval &&
      Number.isFinite(ci.minus) && Number.isFinite(ci.plus) && ci.minus >= 0 && ci.plus >= 0 &&
      ci.minus + ci.plus > 0, 'GDPval interval missing or invalid');
    function count(name: string): number {
      const c = numberAt(cells.get(name), 'elo-' + name.toLowerCase() + '-computed', 'counts');
      requireKaggle(!c.hasConfidenceInterval && !c.hasUnevenConfidenceInterval &&
        Number.isSafeInteger(c.value) && c.value >= 0 && c.date === elo.date, 'GDPval outcome or date mismatch');
      return c.value;
    }
    const wins = count('Wins'), losses = count('Losses'), draws = count('Draws');
    requireKaggle(wins + losses + draws > 0, 'no GDPval outcomes');
    // Clean arithmetic noise only on the two derived endpoints.
    const low = Number((elo.value - ci.minus).toPrecision(15));
    const high = Number((elo.value + ci.plus).toPrecision(15));
    requireKaggle(Number.isFinite(low) && Number.isFinite(high) && low < high && low <= elo.value && high >= elo.value,
      'invalid GDPval bounds');
    return {
      model, setting, score: elo.value, date: elo.date,
      low, high, preserveSourceNumbers: true,
      metrics: { wins, losses, draws, marginBelow: ci.minus, marginAbove: ci.plus },
    };
  });
}

const board: Leaderboard = {
  benchmark: 'gdpval-kaggle',
  url: 'https://www.kaggle.com/benchmarks/kaggle/gdpval-kaggle',
  feed, terms: KAGGLE_TERMS, retainDatedRuns: true,
  stats: {
    wins: { name: 'Wins', unit: 'count' },
    losses: { name: 'Losses', unit: 'count' },
    draws: { name: 'Draws', unit: 'count' },
    marginBelow: { name: 'Lower margin', unit: 'elo' },
    marginAbove: { name: 'Upper margin', unit: 'elo' },
  },
  async fetch() {
    return readGdpvalKaggle(await fetchJson(feed));
  },
};
export default board;
