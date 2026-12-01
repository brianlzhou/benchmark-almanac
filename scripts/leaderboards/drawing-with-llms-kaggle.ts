// Drawing with LLMs (Kaggle competition): teams submit Kaggle Packages that generate SVG code from text prompts.
// Kaggle evaluates generated SVGs using visual question answering and aesthetic quality. Reads final private standings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://www.kaggle.com/competitions/drawing-with-llms/leaderboard';
const FEED = 'https://www.kaggle.com/api/i/competitions.LeaderboardService/GetLeaderboard';
const COMPETITION_ID = 89659;

interface Entry { teamId: number; displayScore: string }
interface Team { teamId: number; teamName: string; submissionCount: number; lastSubmissionDate?: string; solutionWriteUpUrl?: string }
interface Response { privateLeaderboard?: Entry[]; publicLeaderboard?: Entry[]; teams?: Team[] }

const board: Leaderboard = {
  benchmark: 'drawing-with-llms-kaggle',
  url: PAGE,
  feed: `${FEED} (competitionId ${COMPETITION_ID})`,
  terms: 'Kaggle public competition standings endpoint; Kaggle Terms of Use apply.',
  stats: {
    submissions: { name: 'Submissions', unit: 'count' },
    publicScore: { name: 'Public leaderboard score', unit: 'score', better: 'higher' },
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
    if (!standings || standings.length < 1000) throw new Error(`Drawing with LLMs: incomplete standings (${standings?.length ?? 0} rows)`);
    return standings.map((entry) => {
      const team = teams.get(entry.teamId);
      const score = Number(entry.displayScore);
      if (!team?.teamName || !Number.isFinite(score)) throw new Error('Drawing with LLMs: invalid row');
      const metrics: Record<string, number> = { submissions: team.submissionCount };
      const p = pub.get(entry.teamId);
      if (p && Number.isFinite(Number(p))) metrics.publicScore = Number(p);
      return {
        model: team.teamName,
        submitter: team.teamName,
        score,
        date: team.lastSubmissionDate?.slice(0, 10),
        link: team.solutionWriteUpUrl ? new URL(team.solutionWriteUpUrl, PAGE).href : undefined,
        metrics,
      };
    });
  },
};

export default board;
