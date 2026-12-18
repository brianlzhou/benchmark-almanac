import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { count, csvBoard, requireBoard, unique, value } from '../lib/boards/published-rankings.ts';

const feed = 'https://huggingface.co/datasets/carbon-arc/RealCast-bench/raw/main/leaderboard.csv';
const header = 'overall_rank,configuration,overall_rel_mase,win_rate,tier,weekly_rel_mase,weekly_rank,monthly_rel_mase,monthly_rank,daily_rel_mase,daily_rank,model,covariates,organization,params,model_type,license,license_url,commercial_use,note';
const frequencies = ['overall', 'weekly', 'monthly', 'daily'];

export function realcastRows(csv: string): LeaderboardRow[] {
  const data = csvBoard(csv, header);
  requireBoard(data.filter(r => r.model === 'Seasonal Naive').length === 1, 'Seasonal Naive reference');
  for (const prefix of frequencies) {
    const ranks = data.map(r => count(r[prefix + '_rank'], data.length));
    requireBoard(!ranks.includes(0) && new Set(ranks).size === data.length, prefix + ' rank coverage');
    const sorted = data.slice().sort((a,b) => Number(a[prefix + '_rank']) - Number(b[prefix + '_rank']));
    let prior = 0;
    for (const r of sorted) {
      const n = value(r[prefix + '_rel_mase'], 0, Infinity);
      requireBoard(n > 0 && n >= prior && (r.model !== 'Seasonal Naive' || n === 1), prefix + ' relative MASE');
      prior = n;
    }
  }
  const out = data.map((r): LeaderboardRow => {
    const withCovariates = r.covariates === 'past + calendar';
    requireBoard(withCovariates || r.covariates === 'none', 'covariate label');
    const configuration = r.model + (withCovariates ? ' + past & calendar covariates' : '');
    requireBoard(configuration === r.configuration && r.organization && r.license, 'configuration or attribution');
    requireBoard(['yes', 'no', 'restricted'].includes(r.commercial_use), 'license terms');
    const pretrained = r.model_type === 'Pretrained';
    requireBoard(pretrained || r.model_type === 'Statistical', 'model type');
    const size = r.params.match(/^(\d+(?:\.\d+)?)([MB])$/);
    requireBoard(pretrained ? size && +size[1] > 0 : !r.params, 'parameter count');
    const tier = count(r.tier, data.length);
    requireBoard(tier > 0, 'significance tier');
    return {
      model: r.model,
      setting: [withCovariates ? 'Past and calendar covariates' : 'Target series only', r.model_type, r.organization,
        'Commercial use: ' + r.commercial_use, r.note].filter(Boolean).join(' · '),
      score: value(r.overall_rel_mase, 0, Infinity), preserveScorePrecision: true, license: r.license,
      ...(size ? { params: Number(size[1]) / (size[2] === 'M' ? 1000 : 1) } : {}),
      metrics: {
        weekly: +r.weekly_rel_mase, monthly: +r.monthly_rel_mase, daily: +r.daily_rel_mase,
        winRate: value(r.win_rate, 0, 1), tier,
        overallRank: +r.overall_rank, weeklyRank: +r.weekly_rank, monthlyRank: +r.monthly_rank, dailyRank: +r.daily_rank,
      },
    };
  });
  requireBoard(out.filter(r => r.params !== undefined).length >= 18, 'pretrained model coverage');
  return unique(out, 21);
}

export default {
  benchmark: 'realcast-bench',
  url: 'https://huggingface.co/spaces/carbon-arc/RealCast-bench', feed,
  terms: 'Carbon Arc publishes the RealCast-bench leaderboard under CC BY 4.0.',
  headline: 'The overall relative MASE covers 290 tasks. Seasonal Naive scores 1 by definition. Lower values are better.',
  parts: {
    weekly: { name: 'Weekly', better: 'lower' }, monthly: { name: 'Monthly', better: 'lower' },
    daily: { name: 'Daily', better: 'lower' },
  },
  stats: {
    winRate: { name: 'Pairwise win rate', unit: 'score', better: 'higher', note: 'A fraction from 0 to 1. Ties earn half credit.' },
    tier: { name: 'Significance tier', unit: 'count', better: 'lower' },
    overallRank: { name: 'Overall rank', unit: 'count', better: 'lower' },
    weeklyRank: { name: 'Weekly rank', unit: 'count', better: 'lower' },
    monthlyRank: { name: 'Monthly rank', unit: 'count', better: 'lower' },
    dailyRank: { name: 'Daily rank', unit: 'count', better: 'lower' },
  },
  exactMetrics: ['weekly', 'monthly', 'daily', 'winRate'],
  async fetch() { return realcastRows(await fetchText(feed)); },
} satisfies Leaderboard;
