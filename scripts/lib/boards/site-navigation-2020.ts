// EvalAI's 2020 challenge finals. Read only the named challenge phases, never the development boards.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';
import { checkedRows } from './lb-w4-webb-snapshot.ts';

export const navigationFeed = (split: number) =>
  'https://eval.ai/api/jobs/challenge_phase_split/' + split + '/leaderboard/?page_size=1000';
export const navigationPage = (id: number, split: number) =>
  'https://eval.ai/web/challenges/challenge-page/' + id + '/leaderboard/' + split;

interface Entry {
  challenge_phase_split: number;
  leaderboard__schema: { labels: string[]; default_order_by: string };
  error: unknown; result: number[];
  submission__id: number; submission__is_public: boolean;
  submission__participant_team__team_name: string; submission__method_name: string;
  submission__submitted_at: string; submission__is_verified_by_host: boolean; submission__is_baseline: boolean;
}
interface Config {
  challenge: number;
  tracks: [number, string, number][];
  labels: string[];
  headline: number;
  metrics: (values: number[]) => Record<string, number>;
}

export async function navigationResults(config: Config): Promise<LeaderboardRow[]> {
  const rows: LeaderboardRow[] = [];
  for (const [split, track, expected] of config.tracks) {
    if (rows.length) await new Promise(resolve => setTimeout(resolve, 1100));
    const page: { count: number; next: string | null; results: Entry[] } = await fetchJson(navigationFeed(split));
    if (page.next !== null || page.results.length !== page.count) throw new Error('Incomplete EvalAI final ' + split);
    const seen = new Map<number, string>();
    for (const e of page.results) {
      const { labels, default_order_by } = e.leaderboard__schema;
      const team = e.submission__participant_team__team_name.trim();
      const method = e.submission__method_name.trim();
      const id = e.submission__id;
      if (e.error !== null || e.submission__is_public !== true || e.challenge_phase_split !== split ||
          !Number.isInteger(id) || !team || !/^2020-\d\d-\d\dT/.test(e.submission__submitted_at) ||
          labels.join('|') !== config.labels.join('|') || default_order_by !== labels[config.headline] ||
          e.result.length !== labels.length || !e.result.every(x => Number.isFinite(x) && x >= 0) ||
          typeof e.submission__is_baseline !== 'boolean' || typeof e.submission__is_verified_by_host !== 'boolean') {
        throw new Error('Unexpected EvalAI result ' + split);
      }
      const row: LeaderboardRow = {
        model: team, harness: method || team, setting: track, submitter: team,
        link: navigationPage(config.challenge, split), date: e.submission__submitted_at.slice(0, 10),
        verified: e.submission__is_verified_by_host, score: e.result[config.headline],
        metrics: { ...config.metrics(e.result), baseline: Number(e.submission__is_baseline) },
      };
      // iGibson lists submission 71786 twice with two leaderboard IDs. Keep its one identical result.
      if (seen.has(id)) {
        if (seen.get(id) !== JSON.stringify(row)) throw new Error('Conflicting EvalAI submission ' + id);
        continue;
      }
      seen.set(id, JSON.stringify(row));
      rows.push(row);
    }
    if (seen.size !== expected) throw new Error('Unexpected EvalAI final size ' + split);
  }
  return checkedRows(rows, 1, 'EvalAI 2020');
}
