// FER2013 Facial Expression Recognition Challenge (Kaggle competition standings, accuracy in %).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { KAGGLE_COMP_FEED, kaggleCompetitionBoard } from '../lib/boards/kaggle-competition.ts';

const config = {
  benchmark: 'fer2013-facial-expression-recognition-challenge',
  slug: 'challenges-in-representation-learning-facial-expression-recognition-challenge',
  competitionId: 3364,
  scale: 100,
  minRows: 40,
};
type Standing = { teamId: number; displayScore: string; rank?: number };
type Team = {
  teamId: number; teamName: string; submissionCount: number; lastSubmissionDate?: string;
  solutionWriteUpUrl?: string; isBenchmark?: boolean;
};
const original = kaggleCompetitionBoard(config);
const board: Leaderboard = {
  ...original,
  stats: {
    ...original.stats,
    privateRank: { name: 'Private leaderboard place', unit: 'count', better: 'lower' },
    publicRank: { name: 'Public leaderboard place', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ privateLeaderboard: Standing[]; publicLeaderboard: Standing[]; teams: Team[] }>(
      KAGGLE_COMP_FEED, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ competitionId: config.competitionId }) },
    );
    const teams = new Map(data.teams.map(t => [t.teamId, t]));
    const visible = new Map(data.publicLeaderboard.map(e => [e.teamId, e]));
    const final = data.privateLeaderboard;
    if (final.length !== 56 || new Set(final.map(r => r.teamId)).size !== final.length ||
        teams.size !== data.teams.length || visible.size !== data.publicLeaderboard.length) {
      throw new Error('Unexpected Kaggle competition roster for ' + config.competitionId);
    }
    return final.map(entry => {
      const team = teams.get(entry.teamId);
      const pub = visible.get(entry.teamId);
      if (!team?.teamName || !pub || !entry.displayScore || !pub.displayScore ||
          !Number.isFinite(Number(entry.displayScore)) || !Number.isFinite(Number(pub.displayScore)) ||
          !Number.isSafeInteger(team.submissionCount) || team.submissionCount < 1) {
        throw new Error('Incomplete Kaggle team or submission count');
      }
      const metrics: Record<string, number> = {
        submissions: team.submissionCount, publicScore: Number(pub.displayScore) * config.scale,
      };
      // The two leaderboards can select different submissions from the same team.
      // A baseline with no published rank remains unranked.
      for (const [key, place] of [['privateRank', entry.rank], ['publicRank', pub.rank]] as const) {
        if (place === undefined && team.isBenchmark) continue;
        if (place === undefined || !Number.isSafeInteger(place) || place < 1) throw new Error('Invalid Kaggle rank');
        metrics[key] = place;
      }
      return {
        model: team.teamName, submitter: team.teamName,
        score: Number(entry.displayScore) * config.scale, date: team.lastSubmissionDate?.slice(0, 10),
        link: team.solutionWriteUpUrl ? new URL(team.solutionWriteUpUrl, original.url).href : undefined,
        metrics,
      };
    });
  },
};
export default board;
