// Frontier Design Benchmark (Contra Labs and BenchFlow): professional designers on Contra vote blind between two
// outputs for the same real client brief. Read from the data file its page loads (window.FDB_OURS in data/fdb.js):
// each entry's Elo with its interval half-width, win rate with its 95% interval, games, and cost. The "Human golden"
// entry is the designers' own work, not a model, so it is left out. A stealth model ("Gestalt") has no model record and
// shows as an unlisted entry.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { designData } from '../lib/boards/frontier-design.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://contralabs.com/frontierdesign';
const FEED = 'https://contralabs.com/frontierdesign/data/fdb.js';
interface Entry { name: string; org?: string; elo: number; ci?: number; win?: number; winLo?: number; winHi?: number; games?: number; golden?: boolean; cost?: number | null }

const board: Leaderboard = {
  benchmark: 'frontier-design-benchmark',
  costPer: 'run',
  url: PAGE,
  feed: `${FEED} (window.FDB_OURS.models)`,
  terms: 'robots.txt allows the site. Contra Labs states no data license. Results are credited to Contra Labs and BenchFlow.',
  preserveSpreadLabels: 'percentage-intervals',
  measures: { winRate: 'win-rate' },
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    winRateLow: { name: 'Win rate, lower bound', unit: '%' },
    winRateHigh: { name: 'Win rate, upper bound', unit: '%' },
    games: { name: 'Games', unit: 'count' },
    cost: { name: 'Cost per run', unit: 'usd', better: 'lower' },
  },
  aliases: { 'Muse Wonder': 'muse-wonder', 'Qwen3.8 Max': 'qwen-3-8-max' },
  async fetch() {
    const js = await fetchText(FEED);
    const models = designData<Entry[]>(js, 'models', '[');
    const rows: LeaderboardRow[] = models
      .filter((m) => !m.golden && Number.isFinite(m.elo))
      .map((m) => ({
        model: m.name,
        score: m.elo,
        ...(m.ci ? { low: m.elo - m.ci, high: m.elo + m.ci } : {}),
        ...(typeof m.cost === 'number' && Number.isFinite(m.cost) && m.cost > 0 ? { cost: m.cost, preserveCostPrecision: true } : {}),
        metrics: {
          ...(Number.isFinite(m.win) ? { winRate: m.win! } : {}),
          ...(Number.isFinite(m.winLo) ? { winRateLow: m.winLo!, winRateHigh: m.winHi! } : {}),
          ...(Number.isFinite(m.games) ? { games: m.games! } : {}),
          ...(Number.isFinite(m.cost) ? { cost: m.cost! } : {}),
        },
      }));
    if (rows.length < 10) throw new Error(`Frontier Design Benchmark: ${rows.length} models, expected at least 10`);
    return rows;
  },
};
export default board;
