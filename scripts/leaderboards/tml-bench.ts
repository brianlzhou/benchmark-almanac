// The paper's charts have no data labels. Read the underlying CSVs that the authors provide with them.
import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';

const digests = {
  consistency_rank_stddev: '81321a740f9fc6ef345421a69f54fc4b5560ef81dbe064e69406dfff12efe35a',
  consistency_ranks_by_competition: '7a89bed9b9fd8ca22864f2a13ce963c45a408a0e8c068b819f7dc76403b3d899',
  leaderboard_scores: '5f3ac1d6aa4f7d3d2e9e88367a773b0f820036deec31f51daee3cf52f59f2263',
  reliability_pareto_table: '739a16f1c7830fc993ec811fdb601d4e2fc037686d08bb47c7cd2d1645c78846',
  reliability_success_rates: '09497288dc96925b01274d25a8f431ceb7d0cb9054b9749d26f848a4170a9ada',
  scaling_marginal_gains: '97beb9a6fa4f486988f31365c20d085baf7310ea3caa10810b3cdefd4ed69ab8',
  scaling_monotonicity: '991d035be71917599622a3deec83156efd78d22c47b84111b4b9acce65cca915',
  scaling_points_by_budget: '229a4793d5eac78241c642f990e9ffa0ee5893206f714acc1488b51d39edd020',
};
async function data(key: keyof typeof digests) {
  const text = await fetchText(
    'https://raw.githubusercontent.com/MykolaPinchuk/TML-bench/master/docs/paper/figures/v6/' + key + '.csv',
  );
  if (createHash('sha256').update(text).digest('hex') !== digests[key])
    throw new Error('Review changed TML-bench figure data: ' + key);
  // These pinned CSV files contain no quoted fields or embedded separators.
  const [columns, ...lines] = text.trim().split(/\r?\n/);
  const names = columns.split(',');
  return lines.map((line) => {
    const cells = line.split(',');
    if (cells.length !== names.length || line.includes('"')) throw new Error('Unexpected TML-bench CSV columns');
    return Object.fromEntries(names.map((name, j) => [name, cells[j]])) as Record<string, string>;
  });
}

const board: Leaderboard = {
  benchmark: 'tml-bench',
  url: 'https://arxiv.org/abs/2603.05764',
  feed: 'https://raw.githubusercontent.com/MykolaPinchuk/TML-bench/master/docs/paper/figures/v6/leaderboard_scores.csv',
  terms: 'The authors publish the data for Figures 1–4 and Appendix B of arXiv:2603.05764 in their MIT-licensed repository.',
  headline:
    'Figure 1 averages each model’s best normalized result per competition. Scores use a 0–100 scale. Validity and stability cover all time budgets.',
  static: 'paper',
  parts: {
    churn: 'Bank customer churn',
    traffic: 'Würzburg retail foot traffic',
    s5e10: 'Playground Series S5E10',
    s6e1: 'Playground Series S6E1',
  },
  stats: {
    allCells: { name: 'All competition and budget settings', unit: '%', better: 'higher' },
    successRate: { name: 'Valid submissions', unit: '%', better: 'higher' },
    dispersion: { name: 'Relative interquartile range', unit: 'score', better: 'lower' },
    attempts: { name: 'Total attempts', unit: 'count' },
    invalid: { name: 'Invalid submissions', unit: 'count', better: 'lower' },
    failedRuns: { name: 'Runtime errors', unit: 'count', better: 'lower' },
    timeouts: { name: 'Timeouts', unit: 'count', better: 'lower' },
    valid: { name: 'Successful runs', unit: 'count', better: 'higher' },
    rankAvg: { name: 'Mean competition rank', unit: 'score', better: 'lower' },
    rankStd: { name: 'Rank standard deviation', unit: 'score', better: 'lower' },
    gain1: { name: 'Gain from 240 to 600 seconds', unit: 'score', better: 'higher' },
    gain2: { name: 'Gain from 600 to 1,200 seconds', unit: 'score', better: 'higher' },
    monotone: { name: 'Monotonicity rate', unit: '%', better: 'higher' },
    budget240: { name: 'Score at 240 seconds', unit: '%', better: 'higher' },
    budget600: { name: 'Score at 600 seconds', unit: '%', better: 'higher' },
    budget1200: { name: 'Score at 1200 seconds', unit: '%', better: 'higher' },
    churnRank: { name: 'Bank customer churn rank', unit: 'score', better: 'lower' },
    trafficRank: { name: 'Würzburg retail foot traffic rank', unit: 'score', better: 'lower' },
    s5e10Rank: { name: 'Playground Series S5E10 rank', unit: 'score', better: 'lower' },
    s6e1Rank: { name: 'Playground Series S6E1 rank', unit: 'score', better: 'lower' },
  },
  chart: {
    title: 'Performance and valid submissions',
    x: { key: 'successRate', label: 'Valid submissions', unit: '%', better: 'higher' },
    y: { key: 'score', label: 'Performance', unit: '%', better: 'higher' },
    note: 'Each point compares a model’s normalized performance with its rate of valid submissions across attempts.',
  },
  async fetch() {
    const scores = await data('leaderboard_scores');
    const summary = await data('reliability_pareto_table');
    const runs = await data('reliability_success_rates');
    const ranks = await data('consistency_rank_stddev');
    const parts = await data('consistency_ranks_by_competition');
    const budgets = await data('scaling_points_by_budget');
    const growth = await data('scaling_marginal_gains');
    const monotonicity = await data('scaling_monotonicity');

    return summary.map((row) => {
      const one = (table: Record<string, string>[], key?: string, id?: string) => {
        const matches = table.filter((x) => x.model_id === row.model_id && (!key || x[key] === id));
        if (matches.length !== 1) throw new Error('Missing or ambiguous TML-bench row: ' + row.model_id);
        return matches[0];
      };
      const n = (value: string) => {
        if (!value?.trim() || !Number.isFinite(Number(value))) throw new Error('Missing TML-bench value');
        return Number(value);
      };
      const score = n(one(scores, 'variant', 'best_budget_per_comp').score);
      const run = one(runs);
      if (
        score !== n(row.performance_score) ||
        n(run.success_rate) !== n(row.success_rate) ||
        n(run.attempts_total) !== n(row.attempts_total)
      )
        throw new Error('Mismatched TML-bench results');
      const rank = one(ranks);
      const gains = one(growth);
      const metrics: Record<string, number> = {
        allCells: 100 * n(one(scores, 'variant', 'overall_all_cells').score),
        successRate: 100 * n(run.success_rate),
        dispersion: n(row.stability_rel_iqr),
        attempts: n(run.attempts_total),
        invalid: n(run.invalid_submission),
        failedRuns: n(run.runtime_error),
        timeouts: n(run.timeout),
        valid: n(run.successes),
        rankAvg: n(rank.rank_mean),
        rankStd: n(rank.rank_stddev),
        gain1: n(gains.gain_240_to_600),
        gain2: n(gains.gain_600_to_1200),
        monotone: 100 * n(one(monotonicity).monotone_rate),
      };
      for (const [key, id] of Object.entries({
        churn: 'bank-customer-churn-ict-u-ai',
        traffic: 'foot-traffic-wuerzburg-retail-forecasting-2-0',
        s5e10: 'playground-series-s5e10',
        s6e1: 'playground-series-s6e1',
      })) {
        const part = one(parts, 'competition_id', id);
        metrics[key] = 100 * n(part.points);
        metrics[key + 'Rank'] = n(part.rank);
      }
      for (const seconds of [240, 600, 1200])
        metrics['budget' + seconds] = 100 * n(one(budgets, 'budget', String(seconds)).avg_points);
      if (Math.abs(metrics.budget1200 - 100 * n(one(scores, 'variant', 'sota_only').score)) > 1e-8)
        throw new Error('Unexpected TML-bench 1200s profile');
      return { model: row.model_label, score: 100 * score, metrics };
    });
  },
};
export default board;
