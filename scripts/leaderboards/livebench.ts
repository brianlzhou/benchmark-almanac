import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

// The v1 release selector ends on this question set. Models can still be added to it.
// The dated v1 files use underscores. The compact release paths belong to LiveBench 2.0.
const base = 'https://livebench.ai/v1/';
const scores = base + 'table_2026_06_25.csv';
const taxonomy = base + 'categories_2026_06_25.json';
const pricing = base + 'cost_2026_06_25.csv';
const groups: Record<string, string[]> = {
  Reasoning: ['theory_of_mind', 'zebra_puzzle', 'spatial', 'logic_with_navigation'],
  Coding: ['code_generation', 'code_completion'],
  'Agentic Coding': ['javascript', 'typescript', 'python'],
  Mathematics: ['AMPS_Hard', 'integrals_with_game', 'math_comp', 'olympiad'],
  'Data Analysis': ['consecutive_events', 'tablejoin', 'tablereformat'],
  Language: ['connections', 'plot_unscrambling', 'typos'],
  IF: ['paraphrase', 'simplify', 'story_generation', 'summarize'],
};
const suites = Object.values(groups).flat();
const suiteNames: Record<string, string> = {
  AMPS_Hard: 'AMPS Hard', javascript: 'JavaScript', python: 'Python', typescript: 'TypeScript',
  tablejoin: 'Table join', tablereformat: 'Table reformat', math_comp: 'Math competition',
};
const parts = Object.fromEntries(Object.keys(groups).map(k => [k, { name: k === 'IF' ? 'Instruction following' : k, group: 'Category' }]));
const summary: Record<string, BoardStat> = {
  avg_input_tokens: { name: 'Average input tokens per task', unit: 'tokens' },
  avg_output_tokens: { name: 'Average output tokens per task', unit: 'tokens' },
  input_price_per_million: { name: 'Input price per million tokens', unit: 'usd-per-mtok', better: 'lower' },
  output_price_per_million: { name: 'Output price per million tokens', unit: 'usd-per-mtok', better: 'lower' },
  cost_per_question: { name: 'Published cost per question', unit: 'usd', better: 'lower' },
  cost_per_successful_task: { name: 'Cost per successful task', unit: 'usd', better: 'lower' },
};
const stats: Record<string, BoardStat> = { ...summary };
for (const k of suites) {
  const name = suiteNames[k] ?? k[0].toUpperCase() + k.slice(1).replaceAll('_', ' ');
  parts['suite:' + k] = { name, group: 'Task' };
  stats['suiteCost:' + k] = { name: name + ' total cost', unit: 'usd', better: 'lower' };
  stats['nq_' + k] = { name: name + ' task count', unit: 'count' };
  stats['out_' + k] = { name: name + ' average output tokens', unit: 'tokens' };
}

function rows(csv: string, keys: string[]) {
  const cols = csv.split(/\r?\n/, 1)[0].split(',');
  if (cols.length !== keys.length || keys.some(k => !cols.includes(k)) ||
      csv.trim().split(/\r?\n/).some(r => r.split(',').length !== cols.length))
    throw new Error('LiveBench v1 CSV columns changed');
  const out = parseCsv(csv);
  if (out.length < 71 || out.some(r => !r.model.trim()) || out.length !== new Set(out.map(r => r.model)).size)
    throw new Error('LiveBench v1 missing or duplicate run');
  return out;
}

function value(s: string): number {
  if (!/^\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(Number(s))) throw new Error('Invalid LiveBench v1 value');
  return Number(s);
}
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export function parseV1(table: string, categories: string, costs: string): LeaderboardRow[] {
  const cats = JSON.parse(categories) as Record<string, string[]>;
  if (Object.keys(cats).length !== 7 || Object.keys(groups).some(k => JSON.stringify(groups[k]) !== JSON.stringify(cats[k])))
    throw new Error('Unexpected LiveBench v1 category map');
  const runs = rows(table, ['model', ...suites]);
  const costRows = rows(costs, ['model', ...suites, ...suites.map(k => 'nq_' + k), ...suites.map(k => 'out_' + k), ...Object.keys(summary)]);
  const prices = new Map(costRows.map(r => [r.model, r]));
  if (prices.size !== runs.length) throw new Error('LiveBench v1 score and price counts differ');
  return runs.map(r => {
    const c = prices.get(r.model);
    if (!c) throw new Error('Missing LiveBench v1 price row');
    const metrics: Record<string, number> = {};
    for (const key of Object.keys(summary)) metrics[key] = value(c[key]);
    let total = 0, count = 0;
    const means = Object.entries(cats).map(([category, keys]) => {
      const mean = average(keys.map(k => {
        const accuracy = value(r[k]), tasks = value(c['nq_' + k]), cost = value(c[k]);
        if (accuracy > 100 || !Number.isInteger(tasks) || tasks < 1) throw new Error('Invalid LiveBench v1 suite');
        metrics['suite:' + k] = accuracy;
        metrics['suiteCost:' + k] = cost;
        metrics['nq_' + k] = tasks;
        metrics['out_' + k] = value(c['out_' + k]);
        total += cost;
        count += tasks;
        return accuracy;
      }));
      metrics[category] = Number(mean.toFixed(8));
      return mean;
    });
    const cost = total / count;
    if (Math.abs(cost - metrics.cost_per_question) > .000051) throw new Error('LiveBench v1 costs disagree');
    const model = r.model;
    const setting = model.match(/-(thinking-(?:64k|auto)-(?:high|medium)-effort)$/)?.[1] ??
      (model === 'gpt-5.2-2025-12-11-high' ? 'high' : undefined);
    return { model, score: Number(average(means).toFixed(2)), setting, cost: cost > 0 ? cost : undefined, tokens: metrics.avg_output_tokens, metrics };
  });
}

const board: Leaderboard = {
  benchmark: 'livebench',
  url: 'https://livebench.ai/#/release/2026-06-25',
  feed: scores,
  terms: 'LiveBench publishes the dated v1 results, categories and costs on livebench.ai.',
  headline: 'LiveBench averages the task scores within each category and gives the seven categories equal weight. These results use the final v1 question set.',
  aliases: {
    'claude-opus-4-5-20251101-thinking-64k-high-effort': 'claude-opus-4-5',
    'claude-opus-4-6-thinking-auto-high-effort': 'claude-opus-4-6',
    'claude-sonnet-4-6-thinking-auto-medium-effort': 'claude-sonnet-4-6',
    'gpt-5.2-2025-12-11-high': 'gpt-5-2',
    'nemotron-3-ultra-550b-a55b': 'nemotron-3-ultra',
  },
  parts, stats,
  exactMetrics: [...Object.keys(stats), ...Object.keys(parts)],
  chart: {
    title: 'Score vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Global Average', unit: '%', better: 'higher' },
    note: 'LiveBench divides each model’s total cost by its own number of evaluated tasks.',
  },
  async fetch() {
    const table = await fetchText(scores, {}, 1);
    await new Promise(resolve => setTimeout(resolve, 1100));
    const cats = await fetchText(taxonomy, {}, 1);
    await new Promise(resolve => setTimeout(resolve, 1100));
    return parseV1(table, cats, await fetchText(pricing, {}, 1));
  },
};
export default board;
