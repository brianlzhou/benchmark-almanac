// TetrisBench ranks models by their percentage of head-to-head Tetris games won.
// The comparison page reads the totals and each pair's record from its benchmark statistics endpoint.
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://tetrisbench.com/api/benchmark-stats';
interface RecordOfPlay { wins: number; losses: number; draws: number; totalGames: number }
interface Stats {
  totalGames?: number;
  ok: boolean; models: string[]; modelNames: Record<string, string>;
  totals: Record<string, RecordOfPlay & { winRate: number }>;
  matrix: Record<string, Record<string, RecordOfPlay>>;
}
const board: Leaderboard = {
  benchmark: 'tetrisbench', url: 'https://tetrisbench.com/tetrisbench/', feed,
  terms: 'The public comparison page reads this endpoint without authentication.',
  stats: {
    wins: { name: 'Wins', unit: 'count' }, losses: { name: 'Losses', unit: 'count' },
    'wins vs Claude Fable 5': { name: 'Wins vs Claude Fable 5', unit: 'count' }, 'losses vs Claude Fable 5': { name: 'Losses vs Claude Fable 5', unit: 'count' },
    'wins vs Kimi K3': { name: 'Wins vs Kimi K3', unit: 'count' }, 'losses vs Kimi K3': { name: 'Losses vs Kimi K3', unit: 'count' },
    'wins vs GPT-5.6 Sol': { name: 'Wins vs GPT-5.6 Sol', unit: 'count' }, 'losses vs GPT-5.6 Sol': { name: 'Losses vs GPT-5.6 Sol', unit: 'count' },
    'wins vs Claude Opus 4.8': { name: 'Wins vs Claude Opus 4.8', unit: 'count' }, 'losses vs Claude Opus 4.8': { name: 'Losses vs Claude Opus 4.8', unit: 'count' },
  },
  async fetch() {
    const data = await fetchJson<Stats>(feed);
    // The January comparison covers six different models. A minimum row count
    // would let that edition replace all six matchups from November.
    const labels = ['Claude Fable 5', 'Kimi K3', 'GPT-5.6 Sol', 'Claude Opus 4.8'];
    if (data.ok !== true || !Array.isArray(data.models) || data.models.length !== labels.length ||
        !data.modelNames || !data.totals || !data.matrix) throw new Error('Incomplete TetrisBench results');
    const names = new Set(data.models.map(id => data.modelNames[id] || id));
    if (!labels.every(label => names.has(label))) {
      throw new Error('Review the changed TetrisBench model group');
    }

    let games = 0;
    const rows = data.models.map(id => {
      if (!data.totals[id]) throw new Error('Missing TetrisBench totals for ' + id);
      const { wins, losses, draws, totalGames, winRate } = data.totals[id];
      const metrics: Record<string, number> = { wins, losses };
      const opponents = data.models.filter(other => other !== id);
      if (Object.keys(data.matrix[id] ?? {}).length !== opponents.length) throw new Error('Incomplete TetrisBench matrix');
      let won = 0, lost = 0, tied = 0;
      for (const opponent of opponents) {
        const record = data.matrix[id][opponent], reverse = data.matrix[opponent]?.[id];
        // The retained November results include five games for every pair.
        if (!record || !reverse || record.totalGames < 5 ||
            ![record.wins, record.losses, record.draws, record.totalGames].every(n => Number.isSafeInteger(n) && n >= 0) ||
            record.totalGames !== record.wins + record.losses + record.draws ||
            record.wins !== reverse.losses || record.losses !== reverse.wins || record.draws !== reverse.draws) {
          throw new Error('Invalid TetrisBench pairing for ' + id + ' and ' + opponent);
        }
        won += record.wins;
        lost += record.losses;
        tied += record.draws;
        for (const key of ['wins', 'losses'] as const) {
          metrics[key + ' vs ' + (data.modelNames[opponent] || opponent)] = record[key];
        }
      }
      if (wins !== won || losses !== lost || draws !== tied || !Number.isSafeInteger(totalGames) ||
          totalGames !== won + lost + tied || !Number.isFinite(winRate) || winRate < 0 || winRate > 100 ||
          Math.abs(winRate - wins * 100 / totalGames) > 0.005) throw new Error('Invalid game record for ' + id);
      games += totalGames;
      return { model: data.modelNames[id] || id, score: winRate, trials: totalGames, metrics };
    });
    if (data.totalGames !== undefined && data.totalGames !== games / 2) throw new Error('Invalid TetrisBench game total');
    return rows;
  },
};
export default board;
