// CARLA Autonomous Driving Leaderboard 1.0 (0.9.10.1 final preserved snapshot).
// leaderboard.carla.org/leaderboard/ serves static JSON snapshots for the Sensors and Map tracks
// (/debug/lb1_sensors.json and /debug/lb1_map.json). Headline score is Driving score (route completion multiplied
// by infraction penalty, 0 to 100, higher is better), with route completion (%) and infraction penalty (0 to 1) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://leaderboard.carla.org/leaderboard/';
const SENSORS = 'https://leaderboard.carla.org/debug/lb1_sensors.json';
const MAP = 'https://leaderboard.carla.org/debug/lb1_map.json';

interface CarlaEntry {
  team_name?: string;
  method_name?: string;
  metrics?: (number | string)[];
  paper_url?: string;
  repo_url?: string;
  web_site_url?: string;
}

const board: Leaderboard = {
  benchmark: 'carla-autonomous-driving-leaderboard-1-0',
  url: PAGE,
  feed: `${SENSORS} (and ${MAP})`,
  terms: 'Public preserved leaderboard snapshots hosted on leaderboard.carla.org; robots.txt allows all paths.',
  stats: {
    routeCompletion: { name: 'Route completion', unit: '%', better: 'higher' },
    infractionPenalty: { name: 'Infraction penalty', unit: 'score', better: 'higher', note: 'Multiplicative factor from 0 to 1 penalizing collisions and rule violations.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [sensors, map] = await Promise.all([
      fetchJson<{ entries?: CarlaEntry[] }>(SENSORS),
      fetchJson<{ entries?: CarlaEntry[] }>(MAP),
    ]);
    const rows: LeaderboardRow[] = [];
    const read = (entries: CarlaEntry[] | undefined, track: string) => {
      for (const e of entries ?? []) {
        const team = e.team_name?.replace(/\s*\*\s*$/, '').trim();
        const method = e.method_name?.trim();
        const drivingScore = Number(e.metrics?.[0]);
        if (!team || !Number.isFinite(drivingScore)) continue;
        const routeCompletion = Number(e.metrics?.[1]);
        const infractionPenalty = Number(e.metrics?.[2]);
        const metrics: Record<string, number> = {};
        if (Number.isFinite(routeCompletion)) metrics.routeCompletion = Number(routeCompletion.toFixed(3));
        if (Number.isFinite(infractionPenalty)) metrics.infractionPenalty = Number(infractionPenalty.toFixed(3));
        const link = [e.paper_url, e.repo_url, e.web_site_url].find((u) => typeof u === 'string' && /^https?:\/\//.test(u.trim()));
        rows.push({
          model: method ? `${team} (${method})` : team,
          submitter: team,
          setting: track,
          score: Number(drivingScore.toFixed(3)),
          ...(link ? { link: link.trim() } : {}),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    };
    read(sensors.entries, 'Sensors track');
    read(map.entries, 'Map track');
    if (rows.length < 8) throw new Error(`CARLA 1.0: expected at least 8 entries, got ${rows.length}`);
    return rows;
  },
};

export default board;
