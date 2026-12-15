// Test phase 6964 covers all 16 temporal operators. EvalAI calls the overall accuracy AvgAcc.
// The board labels most entries by team. A submission is not a score for its underlying base model.
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

interface Entry {
  challenge_phase_split: number;
  result: number[];
  submission__method_name: string;
  submission__submitted_at: string;
  submission__participant_team__team_name: string;
  submission__is_public: boolean;
  submission__is_verified_by_host: boolean;
  leaderboard__schema: { labels: string[]; default_order_by: string };
}

const feed = 'https://eval.ai/api/jobs/challenge_phase_split/6964/leaderboard/?page_size=100';
const board: Leaderboard = {
  benchmark: 'timelogic',
  url: 'https://eval.ai/web/challenges/challenge-page/2690/leaderboard/6964',
  feed,
  terms: 'The TimeLogic organizers publish the public test results on EvalAI. The leaderboard endpoint has no robots.txt restriction.',
  headline: 'Overall accuracy across 16 temporal operators on the CVPR 2026 test set. Entries identify team submissions.',
  verified: 'verified by the EvalAI host',
  async fetch() {
    const data = await fetchJson<{ results: Entry[]; count: number; next: string | null }>(feed);
    if (data.next || data.results.length !== data.count) throw new Error('TimeLogic: incomplete test leaderboard');
    const rows = data.results.filter((e) => e.submission__is_public).map((e) => {
      const schema = e.leaderboard__schema;
      const [score] = e.result;
      const team = e.submission__participant_team__team_name.trim();
      const method = e.submission__method_name.trim();
      if (e.challenge_phase_split !== 6964 || schema.labels.join('|') !== 'AvgAcc' ||
          schema.default_order_by !== 'AvgAcc' || e.result.length !== 1 || !team ||
          !Number.isFinite(score) || score < 0 || score > 100) throw new Error('TimeLogic: invalid test result');
      return {
        model: method ? method + ' (' + team + ')' : team,
        submitter: team, date: e.submission__submitted_at.slice(0, 10),
        verified: e.submission__is_verified_by_host, score,
      };
    });
    return verifyRows(rows, 18, 'TimeLogic');
  },
};
export default board;
