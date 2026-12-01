// SkillLifeBench: evaluates agents on 89 skill execution tasks under clean and adversarial runtime conditions.
// Reads the MIT-licensed runtime leaderboard CSV from the official GitHub repository (joint success rate %).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://github.com/Tasselszcx/SkillLifeBench#results';
const FEED = 'https://raw.githubusercontent.com/Tasselszcx/SkillLifeBench/HEAD/data/runtime/runtime-leaderboard.csv';

const board: Leaderboard = {
  benchmark: 'skilllifebench',
  url: PAGE,
  feed: FEED,
  terms: 'MIT-licensed GitHub repository file published by the SkillLifeBench authors.',
  parts: {
    cleanTsr: 'Clean task success rate',
    challengedTsr: 'Challenged task success rate',
  },
  stats: {
    casesPerCondition: { name: 'Cases per condition', unit: 'count' },
    jointSuccessCount: { name: 'Joint successes', unit: 'count', better: 'higher' },
    taskChangePp: { name: 'Task change under challenge', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    const parsed = parseCsv(csv);
    if (parsed.length < 10) throw new Error(`SkillLifeBench: only ${parsed.length} rows`);
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const model = r.model?.trim();
      const score = Number(r.joint_SR_percent);
      if (!model || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      const add = (k: string, raw: string | undefined, dp = 2) => {
        const v = Number(raw);
        if (raw !== undefined && raw !== '' && Number.isFinite(v)) metrics[k] = Number(v.toFixed(dp));
      };
      add('cleanTsr', r.clean_TSR_percent);
      add('challengedTsr', r.challenged_TSR_percent);
      add('casesPerCondition', r.N_per_condition, 0);
      add('jointSuccessCount', r.joint_success_T, 0);
      add('taskChangePp', r.task_change_pp);
      rows.push({
        model,
        score: Number(score.toFixed(2)),
        open: r.weights === 'Open' ? true : r.weights === 'Closed' ? false : undefined,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`SkillLifeBench: only ${rows.length} valid rows`);
    return rows;
  },
};

export default board;
