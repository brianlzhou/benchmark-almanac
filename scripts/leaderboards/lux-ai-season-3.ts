// Kaggle's completed Lux AI Season 3 standings use ratings, including negative ones.
// Join by team ID. These entries are teams and submissions, with no model attribution.
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { KAGGLE_COMP_FEED, KAGGLE_COMP_TERMS } from '../lib/boards/kaggle-competition.ts';

const competitionId = 86411;
const url = 'https://www.kaggle.com/competitions/lux-ai-season-3/leaderboard';
interface Result { teamId: number; rank: number; displayScore: string }
interface Team {
  teamId: number;
  teamName: string;
  submissionCount: number;
  lastSubmissionDate: string;
  solutionWriteUpUrl?: string;
}
interface Standings { privateLeaderboard: Result[]; publicLeaderboard: Result[]; teams: Team[] }

function rating(row: Result) {
  if (!/^-?\d+(?:\.\d+)?$/.test(row.displayScore) || !Number.isInteger(row.rank) || row.rank < 1) {
    throw new Error('Invalid Lux AI rank or rating');
  }
  return Number(row.displayScore);
}

const board: Leaderboard = {
  benchmark: 'lux-ai-season-3',
  url,
  feed: `${KAGGLE_COMP_FEED} (competitionId ${competitionId})`,
  terms: KAGGLE_COMP_TERMS,
  stats: {
    rank: { name: 'Final rank', unit: 'count', better: 'lower' },
    submissions: { name: 'Submissions', unit: 'count' },
    publicScore: { name: 'Public rating', unit: 'rating', better: 'higher' },
    publicRank: { name: 'Public rank', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const data = await fetchJson<Standings>(KAGGLE_COMP_FEED, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ competitionId }),
    });
    const teams = new Map(data.teams.map(team => [team.teamId, team]));
    const published = new Map(data.publicLeaderboard.map(row => [row.teamId, row]));
    const finals = data.privateLeaderboard;
    if (finals.length !== 701 || new Set(finals.map(row => row.teamId)).size !== finals.length ||
        published.size !== data.publicLeaderboard.length || teams.size !== data.teams.length) {
      throw new Error('Incomplete or duplicate Lux AI Season 3 standings');
    }
    // A team such as “Monkey” can share a name with an unrelated model. Keep the exact submitter.
    const names = new Set<string>();
    return finals.map(row => {
      const team = teams.get(row.teamId), entry = published.get(row.teamId);
      const model = team?.teamName.trim();
      if (!team || !entry || !model || names.has(model) || !Number.isInteger(team.submissionCount) ||
          team.submissionCount < 1 || !/^\d{4}-\d\d-\d\dT/.test(team.lastSubmissionDate)) {
        throw new Error(`Invalid Lux AI entry for team ${row.teamId}`);
      }
      names.add(model);
      const link = team.solutionWriteUpUrl ? new URL(team.solutionWriteUpUrl, url).href : undefined;
      if (link && !link.startsWith('https://www.kaggle.com/competitions/lux-ai-season-3/writeups/')) {
        throw new Error('Unexpected Lux AI write-up URL');
      }
      return {
        model: model + ' (Lux AI team)', submitter: model, score: rating(row), date: team.lastSubmissionDate.slice(0, 10), link,
        metrics: { rank: row.rank, submissions: team.submissionCount, publicScore: rating(entry), publicRank: entry.rank },
      };
    });
  },
};

export default board;
