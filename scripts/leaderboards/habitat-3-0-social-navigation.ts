// Habitat 3.0 Social Navigation benchmark (Puig et al., ICLR 2024, arXiv:2310.13724).
// The project page (aihabitat.org/habitat3/) has no results table; Appendix Table 2 of the arXiv paper
// reports full Social Navigation baseline results (S, SPS, F, CR, BYR, TD, FD) for End-to-end RL and its
// four sensor ablations alongside a privileged Heuristic Expert (excluded via notModels as a map-access baseline).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2310.13724';

const SETTING_MAP: Record<string, { model: string; setting?: string }> = {
  'heuristic expert': { model: 'Heuristic Expert' },
  'end-to-end rl': { model: 'End-to-end RL', setting: 'Full sensors' },
  '- humanoid gps': { model: 'End-to-end RL', setting: 'Without humanoid GPS' },
  '- humanoid detector': { model: 'End-to-end RL', setting: 'Without humanoid detector' },
  '- arm depth': { model: 'End-to-end RL', setting: 'Without arm depth' },
  '- arm depth + arm rgb': { model: 'End-to-end RL', setting: 'Without arm depth, with arm RGB' },
};

const board: Leaderboard = {
  benchmark: 'habitat-3-0-social-navigation',
  static: 'paper',
  url: 'https://aihabitat.org/habitat3/',
  feed: FEED,
  terms: PAPER_TERMS,
  notModels: /^Heuristic Expert$/i,
  stats: {
    sps: { name: 'Finding success weighted by path steps', unit: '%', better: 'higher', note: 'Finding success scaled by path efficiency relative to an oracle.' },
    followingRate: { name: 'Following rate', unit: '%', better: 'higher', note: 'Share of steps spent following the humanoid within target range.' },
    collisionRate: { name: 'Collision rate', unit: '%', better: 'lower', note: 'Share of episodes with a robot-humanoid collision.' },
    backupYieldRate: { name: 'Backup-yield rate', unit: '%', better: 'higher', note: 'Share of episodes where the robot yields by backing up.' },
    totalDistance: { name: 'Total distance', unit: 'score', better: 'lower', note: 'Mean distance between robot and humanoid in meters across the episode.' },
    followingDistance: { name: 'Following distance', unit: 'score', better: 'lower', note: 'Mean distance between robot and humanoid in meters after first encounter.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = inlinePaperTables(html);
    const tbl = tables.find((g) => {
      const h = (g[0] ?? []).join(' ');
      return /\bSPS\b/.test(h) && /\bBYR\b/.test(h) && /\bFD\b/.test(h);
    });
    if (!tbl || tbl.length < 3) throw new Error('Habitat 3.0 Social Navigation Table 2 missing');

    const pct = (s: string | undefined) => {
      const v = num(s);
      return v !== undefined ? Number((v * 100).toFixed(1)) : undefined;
    };

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const rawLabel = (r[0] ?? '').replace(/−/g, '-').replace(/\s+/g, ' ').trim();
      const mapped = SETTING_MAP[rawLabel.toLowerCase()];
      const score = pct(r[1]);
      if (!mapped || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const sps = pct(r[2]);
      const followingRate = pct(r[3]);
      const collisionRate = pct(r[4]);
      const backupYieldRate = pct(r[5]);
      const totalDistance = num(r[6]);
      const followingDistance = num(r[7]);
      if (sps !== undefined) metrics.sps = sps;
      if (followingRate !== undefined) metrics.followingRate = followingRate;
      if (collisionRate !== undefined) metrics.collisionRate = collisionRate;
      if (backupYieldRate !== undefined) metrics.backupYieldRate = backupYieldRate;
      if (totalDistance !== undefined) metrics.totalDistance = totalDistance;
      if (followingDistance !== undefined) metrics.followingDistance = followingDistance;
      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score,
        date: '2023-10-20',
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
