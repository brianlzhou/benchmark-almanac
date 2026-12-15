// Shared HTML reader for Habitat Challenge 2020 PointNav and ObjectNav leaderboards on aihabitat.org.
import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { num, tables } from '../html.ts';
import { checked } from './arxiv-span-tables.ts';

export const HABITAT_2020_URL = 'https://aihabitat.org/challenge/2020/';
export const HABITAT_TERMS = 'Public challenge results published by Meta AI Habitat; attribution and upstream terms apply.';

export const HABITAT_2020_STATS: Record<string, BoardStat> = {
  softSpl: { name: 'Soft SPL', unit: 'score', better: 'higher', note: 'Progress toward the goal weighted by path efficiency on a 0 to 1 scale.' },
  distanceToGoal: { name: 'Distance to goal', unit: 'score', better: 'lower', note: 'Mean geodesic distance remaining to the goal in meters.' },
  success: { name: 'Success rate', unit: '%', better: 'higher', note: 'Share of episodes reaching the goal.' },
};

export function habitat2020Board(benchmark: string, task: 'PointNav' | 'ObjectNav'): Leaderboard {
  return {
    benchmark,
    url: HABITAT_2020_URL,
    feed: HABITAT_2020_URL,
    terms: HABITAT_TERMS,
    stats: HABITAT_2020_STATS,
    async fetch(): Promise<LeaderboardRow[]> {
      const html = await fetchText(HABITAT_2020_URL);
      const heading = new RegExp(`<h4[^>]*>\\s*${task}\\s+Challenge\\s+Leaderboard[^<]*</h4>([\\s\\S]*?)</table>`, 'i');
      const m = html.match(heading);
      if (!m) throw new Error(`Habitat 2020 ${task} table heading missing`);
      const tbl = tables(`${m[1]}</table>`)[0];
      if (!tbl || tbl.length < 2) throw new Error(`Habitat 2020 ${task} table empty`);
      const heads = tbl[0].map((c) => c.text.toUpperCase());
      const iTeam = heads.indexOf('TEAM');
      const iSpl = heads.indexOf('SPL');
      const iSoft = heads.indexOf('SOFT_SPL');
      const iDist = heads.indexOf('DISTANCE_TO_GOAL');
      const iSucc = heads.indexOf('SUCCESS');
      if (iTeam < 0 || iSpl < 0) throw new Error(`Habitat 2020 ${task} columns changed`);

      const rows: LeaderboardRow[] = [];
      for (const r of tbl.slice(1)) {
        const model = (r[iTeam]?.text ?? '').trim();
        const score = num(r[iSpl]?.text);
        if (!model || score === undefined) continue;
        const metrics: Record<string, number> = {};
        const softSpl = iSoft >= 0 ? num(r[iSoft]?.text) : undefined;
        const dist = iDist >= 0 ? num(r[iDist]?.text) : undefined;
        const succ = iSucc >= 0 ? num(r[iSucc]?.text) : undefined;
        if (softSpl !== undefined) metrics.softSpl = softSpl;
        if (dist !== undefined) metrics.distanceToGoal = dist;
        if (succ !== undefined) metrics.success = Number((succ * 100).toFixed(2));
        rows.push({
          model,
          submitter: model,
          score,
          date: '2020-05-31',
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
      return checked(rows, 5);
    },
  };
}
