// Anthropic Project Fetch: Phase Two — completion time in minutes (lower is better) read from the research post payload.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { nextFlight } from '../lib/html.ts';

const PAGE = 'https://www.anthropic.com/research/project-fetch-phase-two';

const board: Leaderboard = {
  benchmark: 'project-fetch-phase-two',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (Next.js flight chart summary)`,
  terms: 'Public Anthropic research post. Benchmark Almanac credits Anthropic and links the source.',
  notModels: /^Team Claude(?:-less)?$/i,
  async fetch(): Promise<LeaderboardRow[]> {
    const flight = nextFlight(await fetchText(PAGE));
    const m = flight.match(/Claude Opus 4\.7 alone completed tasks in (\d+) minutes (\d+) seconds/i);
    if (!m) throw new Error('Project Fetch Phase Two completion time missing');
    const minutes = Math.round((Number(m[1]) + Number(m[2]) / 60) * 100) / 100;
    const rows: LeaderboardRow[] = [{ model: 'Claude Opus 4.7', score: minutes, setting: 'autonomous without human assistance' }];
    return rows;
  },
};

export default board;
