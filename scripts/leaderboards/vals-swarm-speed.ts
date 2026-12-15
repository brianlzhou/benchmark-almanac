// Vals AI Swarm Speed: multi-agent team efficiency (%) versus single-agent baseline, with speedup and final task scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { VALS_TERMS, valsPage } from './vals-index.ts';

const SLUG = 'swarm_speed';
const URL = valsPage(SLUG);

const board: Leaderboard = {
  benchmark: 'vals-swarm-speed',
  url: URL,
  feed: URL,
  terms: VALS_TERMS,
  stats: {
    speedup: { name: 'Wall-clock speedup', unit: 'speedup', better: 'higher' },
    tokenMultiplier: { name: 'Token multiplier vs single agent', unit: 'score', better: 'lower' },
    teamScore: { name: 'Team final score', unit: '%', better: 'higher' },
    singleAgentScore: { name: 'Single-agent final score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    const re = /aria-label="([^":]+):\s*([\d.]+)%\s*efficient,\s*speedup\s*([\d.]+)[×x],\s*([\d.]+)[×x]\s*the tokens to get there,\s*final score\s*([\d.]+)%\s*for the team and\s*([\d.]+)%\s*for the single agent"/g;
    for (const m of html.matchAll(re)) {
      const model = m[1].trim();
      if (seen.has(model)) continue;
      seen.add(model);
      rows.push({
        model,
        score: Number(m[2]),
        metrics: {
          speedup: Number(m[3]),
          tokenMultiplier: Number(m[4]),
          teamScore: Number(m[5]),
          singleAgentScore: Number(m[6]),
        },
      });
    }
    if (rows.length < 2) throw new Error(`Expected at least 2 Vals Swarm Speed rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
