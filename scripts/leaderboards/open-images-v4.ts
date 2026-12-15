// Google identifies object detection as the main track in the V4 announcement.
// https://storage.googleapis.com/openimages/web/evaluation.html#object_detction_eval
// The official final result covers all 500 classes. The visual relationship challenge
// and the TensorFlow model zoo's separate test split are not competition entries.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { KAGGLE_COMP_FEED, KAGGLE_COMP_TERMS } from '../lib/boards/kaggle-competition.ts';
import { fetchJson } from '../lib/util.ts';

const url = 'https://www.kaggle.com/competitions/google-ai-open-images-object-detection-track/leaderboard';
type Standing = { teamId: number; displayScore: string; rank?: number };
type Team = {
  teamId: number; teamName: string; isBenchmark?: boolean; submissionCount: number;
  lastSubmissionDate: string; solutionWriteUpUrl: string;
};
type Results = { privateLeaderboard: Standing[]; publicLeaderboard: Standing[]; teams: Team[] };

function percentage(value: string) {
  if (!/^0[.]\d{5}$/.test(value)) throw new Error('Unknown Open Images mAP scale');
  return Number(value.slice(2)) / 1000;
}

function standings(entries: Standing[], teams: Map<number, Team>) {
  const ranked = new Map<number, { score: number; rank: number }>();
  const ranks = new Set<number>();
  for (const entry of entries) {
    const team = teams.get(entry.teamId);
    if (!team) throw new Error('Unknown Open Images team');
    if (team.isBenchmark && team.teamName === 'Sample Submission Benchmark' && entry.rank == null) continue;
    const { rank } = entry;
    if (!rank || !Number.isInteger(rank) || rank < 1 || rank > 452 || ranks.has(rank) ||
        ranked.has(entry.teamId) || team.isBenchmark) throw new Error('Invalid Open Images standing');
    ranks.add(rank);
    ranked.set(entry.teamId, { score: percentage(entry.displayScore), rank });
  }
  if (ranked.size !== 452) throw new Error('Incomplete Open Images 2018 standings');
  return ranked;
}

const board: Leaderboard = {
  benchmark: 'open-images-v4',
  url, feed: KAGGLE_COMP_FEED, terms: KAGGLE_COMP_TERMS, host: 'Kaggle',
  headline: 'Final mean average precision for all 500 classes in the 2018 Open Images object detection challenge, with intersection over union above 0.5. Entries name the teams that submitted the systems.',
  stats: {
    finalMap: { name: 'Final mAP at published precision', unit: '%', better: 'higher' },
    rank: { name: 'Final place', unit: 'count', better: 'lower' },
    publicScore: { name: 'Public leaderboard mAP', unit: '%', better: 'higher' },
    publicRank: { name: 'Public leaderboard place', unit: 'count', better: 'lower' },
    submissions: { name: 'Submissions', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    // Keep the official ranks and require the private split. There is no public-only fallback.
    const data = await fetchJson<Results>(KAGGLE_COMP_FEED, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ competitionId: 9949 }),
    });
    const teams = new Map(data.teams.map(t => [t.teamId, t]));
    if (teams.size !== data.teams.length) throw new Error('Duplicate team ID');
    const final = standings(data.privateLeaderboard, teams);
    const visible = standings(data.publicLeaderboard, teams);
    const names = new Set<string>();
    return Array.from(final, ([id, { score, rank }]) => {
      const team = teams.get(id)!;
      const shown = visible.get(id);
      const model = team.teamName.trim();
      if (!model || names.has(model) || !shown || !/^2018-\d\d-\d\dT/.test(team.lastSubmissionDate) ||
          !Number.isInteger(team.submissionCount) || team.submissionCount < 1 ||
          (rank <= 3 && model !== ['kivajok', 'PFDet', 'Avengers'][rank - 1])) {
        throw new Error('Unexpected Open Images 2018 team');
      }
      names.add(model);
      if (team.solutionWriteUpUrl && !team.solutionWriteUpUrl.startsWith('/competitions/google-ai-open-images-object-detection-track/writeups/')) {
        throw new Error('Unexpected solution URL');
      }
      return {
        model, submitter: model, score, date: team.lastSubmissionDate.slice(0, 10),
        ...(team.solutionWriteUpUrl ? { link: new URL(team.solutionWriteUpUrl, url).href } : {}),
        metrics: { finalMap: score, rank, publicScore: shown.score, publicRank: shown.rank, submissions: team.submissionCount },
      };
    });
  },
};

export default board;
