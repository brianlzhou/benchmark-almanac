// Shared reader for classic Kaggle competitions using Kaggle's public GetLeaderboard endpoint.
// Multiplies 0-1 scores by `scale` (100 when the benchmark's catalog unit is "%", 1 when "score").
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';

export const KAGGLE_COMP_FEED = 'https://www.kaggle.com/api/i/competitions.LeaderboardService/GetLeaderboard';
export const KAGGLE_COMP_TERMS = 'Kaggle public competition standings endpoint; Kaggle Terms of Use apply.';

interface Entry {
  teamId: number;
  displayScore: string;
}
interface Team {
  teamId: number;
  teamName: string;
  submissionCount: number;
  lastSubmissionDate?: string;
  solutionWriteUpUrl?: string;
}
interface Response {
  privateLeaderboard?: Entry[];
  publicLeaderboard?: Entry[];
  teams?: Team[];
}

export interface KaggleCompetitionConfig {
  benchmark: string;
  slug: string;
  competitionId: number;
  /** 100 when Kaggle reports 0-1 fractions and the benchmark catalog unit is "%"; 1 otherwise. */
  scale: number;
  better?: 'higher' | 'lower';
  minRows?: number;
}

export function kaggleCompetitionBoard(cfg: KaggleCompetitionConfig): Leaderboard {
  const page = `https://www.kaggle.com/competitions/${cfg.slug}/leaderboard`;
  return {
    benchmark: cfg.benchmark,
    url: page,
    feed: `${KAGGLE_COMP_FEED} (competitionId ${cfg.competitionId})`,
    terms: KAGGLE_COMP_TERMS,
    stats: {
      submissions: { name: 'Submissions', unit: 'count' },
      publicScore: { name: 'Public leaderboard score', unit: cfg.scale === 100 ? '%' : 'score', better: cfg.better ?? 'higher' },
    },
    async fetch(): Promise<LeaderboardRow[]> {
      const data = await fetchJson<Response>(KAGGLE_COMP_FEED, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ competitionId: cfg.competitionId }),
      });
      const standings = data.privateLeaderboard?.length ? data.privateLeaderboard : data.publicLeaderboard;
      const teams = new Map((data.teams ?? []).map((t) => [t.teamId, t]));
      const pub = new Map((data.publicLeaderboard ?? []).map((e) => [e.teamId, e.displayScore]));
      if (!standings || standings.length < (cfg.minRows ?? 10)) {
        throw new Error(`Kaggle competition ${cfg.slug}: incomplete standings (${standings?.length ?? 0} rows)`);
      }
      const rows: LeaderboardRow[] = [];
      for (const entry of standings) {
        const team = teams.get(entry.teamId);
        const rawScore = Number(entry.displayScore);
        if (!team?.teamName || !Number.isFinite(rawScore)) continue;
        const metrics: Record<string, number> = {};
        if (typeof team.submissionCount === 'number' && team.submissionCount > 0) metrics.submissions = team.submissionCount;
        const p = pub.get(entry.teamId);
        if (p && Number.isFinite(Number(p))) metrics.publicScore = Number(p) * cfg.scale;
        rows.push({
          model: team.teamName,
          submitter: team.teamName,
          score: rawScore * cfg.scale,
          date: team.lastSubmissionDate?.slice(0, 10),
          link: team.solutionWriteUpUrl ? new URL(team.solutionWriteUpUrl, page).href : undefined,
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
      if (rows.length < (cfg.minRows ?? 10)) throw new Error(`Kaggle competition ${cfg.slug}: too few valid rows (${rows.length})`);
      return rows;
    },
  };
}
