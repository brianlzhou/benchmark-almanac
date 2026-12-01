// Jigsaw Toxic Comment Classification Challenge (Kaggle competition, 2017-2018).
// Kaggle ranks team submissions by mean column-wise ROC AUC (0 to 1, converted to 0 to 100 to match the benchmark unit).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://www.kaggle.com/competitions/jigsaw-toxic-comment-classification-challenge/leaderboard';
const FEED = 'https://www.kaggle.com/api/i/competitions.LeaderboardService/GetLeaderboard';
const COMPETITION_ID = 8076;

interface Entry { teamId: number; displayScore: string }
interface Team { teamId: number; teamName: string; submissionCount: number; lastSubmissionDate?: string; solutionWriteUpUrl?: string }
interface Response { privateLeaderboard?: Entry[]; publicLeaderboard?: Entry[]; teams?: Team[] }

const board: Leaderboard = {
  benchmark: 'jigsaw-toxic-comment-classification',
  url: PAGE,
  feed: `${FEED} (competitionId ${COMPETITION_ID})`,
  terms: 'Kaggle public competition standings endpoint; Kaggle Terms of Use apply.',
  stats: {
    submissions: { name: 'Submissions', unit: 'count' },
    publicScore: { name: 'Public ROC AUC', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Response>(FEED, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ competitionId: COMPETITION_ID }),
    });
    const standings = data.privateLeaderboard;
    const teams = new Map((data.teams ?? []).map((t) => [t.teamId, t]));
    const pub = new Map((data.publicLeaderboard ?? []).map((e) => [e.teamId, e.displayScore]));
    if (!standings || standings.length < 4000) throw new Error(`Jigsaw Toxic Comment: incomplete standings (${standings?.length ?? 0} rows)`);
    return standings.map((entry) => {
      const team = teams.get(entry.teamId);
      const raw = Number(entry.displayScore);
      if (!team?.teamName || !Number.isFinite(raw)) throw new Error('Jigsaw Toxic Comment: invalid row');
      const metrics: Record<string, number> = { submissions: team.submissionCount };
      const p = pub.get(entry.teamId);
      if (p && Number.isFinite(Number(p))) metrics.publicScore = Number((Number(p) * 100).toFixed(4));
      return {
        model: team.teamName,
        submitter: team.teamName,
        score: Number((raw * 100).toFixed(4)),
        date: team.lastSubmissionDate?.slice(0, 10),
        link: team.solutionWriteUpUrl ? new URL(team.solutionWriteUpUrl, PAGE).href : undefined,
        metrics,
      };
    });
  },
};

export default board;
