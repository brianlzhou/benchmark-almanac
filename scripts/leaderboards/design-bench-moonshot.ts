// Moonshot Design Bench (Internal, Elo-score): embedded benchmark JSON in the Kimi K3.1 Pro blog post.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { nextFlight, jsonAfter, num } from '../lib/html.ts';

const PAGE = 'https://www.kimi.com/blog/kimi-k3-1-pro';

const board: Leaderboard = {
  benchmark: 'design-bench-moonshot',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded Design Bench JSON)`,
  terms: 'Public Moonshot AI release post. Benchmark Almanac credits Moonshot AI and links the source.',
  async fetch(): Promise<LeaderboardRow[]> {
    const flight = nextFlight(await fetchText(PAGE));
    const idx = flight.indexOf('"Design Bench (Internal, Elo-score)"');
    if (idx < 0) throw new Error('Design Bench section missing');
    const scores = jsonAfter<{ model: string; value: string | null }[]>(flight.slice(idx), '"scores":');
    const rows: LeaderboardRow[] = [];
    for (const entry of scores) {
      const score = num(entry.value ?? undefined);
      if (score === undefined) continue;
      const cleaned = entry.model.replace(/\s*\n\s*/g, ' ').trim();
      const m = cleaned.match(/\s*\(([^)]+)\)$/);
      rows.push({
        model: m ? cleaned.slice(0, m.index).trim() : cleaned,
        setting: m ? m[1].trim() : undefined,
        score,
      });
    }
    if (!rows.length) throw new Error('Design Bench rows missing');
    return rows;
  },
};

export default board;
