// The project is cumulative. Its GitHub Pages site is gone. The archive captured the page
// and renderer at 08:17:45 UTC and its aggregate results six seconds later on September 8, 2024.
// The renderer sorts by average_score ("Avg Win %"). Keep the two game counts for each
// model because new entrants did not play as many games. Never calculate an average here.
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardW4Snapshot } from '../lib/boards/lb-w4-hf-util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://web.archive.org/web/20240908081751id_/https://wordgamebench.github.io/assets/results.json';
interface RecordRow {
  model_id: string;
  average_score: number;
  wordle_count: number;
  wordle_score: number;
  wordle_avg_attempts: number;
  connections_count: number;
  connections_score: number;
  connections_avg_attempts: number;
}

function percent(n: number) {
  if (typeof n !== 'number' || !(n >= 0 && n <= 1)) throw new Error('Invalid Word Game Bench win rate');
  return Number((100 * n).toPrecision(15));
}

const board: Leaderboard = {
  benchmark: 'word-game-bench',
  url: 'https://web.archive.org/web/20240908081745/https://wordgamebench.github.io/',
  feed,
  terms: 'Zafir Stojanovski published this cumulative Word Game Bench table, preserved by the Internet Archive on September 8, 2024.',
  parts: {
    wordle: { name: 'Wordle', unit: '%' },
    connections: { name: 'Connections', unit: '%' },
  },
  // Preserve the archived fractional means even under live-board precision.
  exactMetrics: ['wordleAttempts', 'connectionsAttempts'],
  stats: {
    wordleGames: { name: 'Wordle games', unit: 'count' },
    connectionsGames: { name: 'Connections games', unit: 'count' },
    wordleAttempts: { name: 'Wordle average attempts', unit: 'count', better: 'lower' },
    connectionsAttempts: { name: 'Connections average attempts', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const data = await fetchJson<RecordRow[]>(feed);
    return checked(data.map(r => {
      if (!/^[\w.-]+\/[\w.-]+$/.test(r.model_id) ||
          ![r.wordle_count, r.connections_count].every(n => Number.isInteger(n) && n > 0) ||
          ![r.wordle_avg_attempts, r.connections_avg_attempts].every(n => Number.isFinite(n) && n > 0)) {
        throw new Error('Incomplete Word Game Bench record');
      }
      const model = r.model_id === 'openai/chatgpt-4o-latest'
        ? r.model_id + ' (snapshot unspecified)' : guardW4Snapshot(r.model_id);
      return {
        model, score: percent(r.average_score), setting: 'Cumulative, September 8, 2024 archive',
        metrics: {
          wordle: percent(r.wordle_score), connections: percent(r.connections_score),
          wordleGames: r.wordle_count, connectionsGames: r.connections_count,
          wordleAttempts: r.wordle_avg_attempts, connectionsAttempts: r.connections_avg_attempts,
        },
      };
    }), 19);
  },
};

export default board;
