import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/project-site-tables.ts';

const feed = 'https://inferencearena.org/api/live/v1/head.json';

interface Model {
  key: string;
  score: number;
  rank: number;
  turns_counted: number;
  tracks_counted: number;
  mean_points: number;
  track_scores: Record<string, number>;
  kinds: Record<string, number>;
  laps: { lap: number; score: number; rank: number }[];
}

const outcomes = { first_engine: 'First engines', faster: 'Faster', no_change: 'No change',
  groundwork: 'Groundwork', slower: 'Slower', rejected: 'Rejected', no_pull_request: 'No pull request', void: 'Void turns' };
const stats: NonNullable<Leaderboard['stats']> = {
  rank: { name: 'Final rank', unit: 'count', better: 'lower' },
  turns: { name: 'Counted turns', unit: 'count' },
  tracks: { name: 'Counted tracks', unit: 'count' },
  points: { name: 'Mean points per turn', unit: 'score', better: 'higher' },
};
for (const [key, name] of Object.entries(outcomes)) stats[key] = { name, unit: 'count' };
for (let i = 1; i <= 6; i++) {
  stats['lap' + i] = { name: 'Score through lap ' + i, unit: 'score', better: 'higher' };
  stats['rank' + i] = { name: 'Rank through lap ' + i, unit: 'count', better: 'lower' };
}

const board: Leaderboard = {
  benchmark: 'inference-arena', url: 'https://inferencearena.org/', feed, stats,
  terms: 'Bake AI supplies public standings and model names to its arena site. The site terms apply.',
  headline: 'The final arena score gives equal weight to each of the six track scores after six laps of hour-long turns.',
  async fetch() {
    const head = JSON.parse(await fetchText(feed));
    if (head.protocol !== 'arena-live/4' || !/^standings\/[a-f\d]+\.json$/.test(head.standings)
        || !/^catalog\.json\?v=[a-f\d]+$/.test(head.catalog) || head.tracks.length !== 6)
      throw new Error('Unexpected Inference Arena edition');
    for (const track of head.tracks)
      if (track.state !== 'finished' || track.stale || track.laps.sealed !== 6) throw new Error('Arena still in progress');
    const result = JSON.parse(await fetchText(new URL(head.standings, feed).href));
    const catalog = JSON.parse(await fetchText(new URL(head.catalog, feed).href));
    if (result.protocol !== head.protocol || catalog.protocol !== head.protocol || catalog.title !== 'Inference Arena'
        || result.rounds.length !== 396 || catalog.tracks.length !== 6 || result.models.length !== 11)
      throw new Error('Incomplete Inference Arena standings');
    const names = new Map<string, string>();
    for (const entry of catalog.models) names.set(entry.key, entry.name);
    const parts: Record<string, string> = {};
    for (const t of catalog.tracks) {
      if (t.rounds !== 66 || t.session_sec !== 3600) throw new Error('Arena schedule changed');
      parts[t.slug] = t.name;
    }
    board.parts = parts;
    return checked(result.models.map((e: Model) => {
      const model = names.get(e.key);
      if (!model || e.tracks_counted !== 6 || e.laps.length !== 6 || e.turns_counted + e.kinds.void !== 36 ||
          Math.abs(e.laps[5].score - e.score) > 1e-12) throw new Error('Incomplete arena entry ' + e.key);
      const metrics: Record<string, number> = {
        rank: e.rank, turns: e.turns_counted, tracks: e.tracks_counted, points: e.mean_points,
      };
      for (const key of Object.keys(parts)) metrics[key] = e.track_scores[key];
      for (const key of Object.keys(outcomes)) metrics[key] = e.kinds[key];
      for (const lap of e.laps) {
        metrics['lap' + lap.lap] = lap.score;
        metrics['rank' + lap.lap] = lap.rank;
      }
      return { model, score: e.score, metrics };
    }));
  },
};
export default board;
