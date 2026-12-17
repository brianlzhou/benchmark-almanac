// The authors publish the JSON that generates the leaderboard alongside the rendered page.
// Import the published Combined scores. Rounded component scores do not reconstruct them.
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/SKYLENAGE-AI/Sci-Agent-Exam/HEAD/leaderboard/data/leaderboard.json';
const roster = [
  'gpt-6-astra', 'claude-fable-5', 'claude-opus-5', 'kimi-k3', 'qwen-3.8-max',
  'gpt-5.6-sol', 'glm-5.3', 'claude-opus-4-8', 'deepseek-v4-pro', 'grok-4.6',
];
interface Category { key: string; label: string; n: number }
interface Data {
  meta: { title: string; n_tasks: number; n_models: number; n_fields: number; n_task_types: number;
    pass_threshold: number; harness: string; combined_formula: string };
  coverage: Record<string, Record<string, number>>;
  models: { id: string; name: string; cost: Record<string, number> }[];
  fields: Category[];
  task_types: Category[];
  scores: Record<string, Record<string, Record<string, number>>>;
}
function pct(value: number) {
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('Missing Sci-Agent-Exam score');
  return Math.round(value * 10000) / 100;
}

const board: Leaderboard = {
  benchmark: "sci-agent-exam",
  url: 'https://github.com/SKYLENAGE-AI/Sci-Agent-Exam#leaderboard',
  feed: FEED,
  terms: "The repository uses Apache License 2.0. Individual scientific tasks retain their original licenses. https://github.com/SKYLENAGE-AI/Sci-Agent-Exam",
  stats: { programmatic: { name: 'Programmatic score', unit: '%', better: 'higher' }, llmJudge: { name: 'LLM judge score', unit: '%', better: 'higher' }, passRateAt95PercentThreshold: { name: 'Pass rate at 95 percent threshold', unit: '%', better: 'higher' }, turns: { name: 'Turns per task', unit: 'count' }, latency: { name: 'Latency', unit: 'seconds', better: 'lower' }, medianCost: { name: 'Median cost per task', unit: 'usd', better: 'lower' }, costPerPoint: { name: 'Cost per score point', unit: 'usd', better: 'lower' } },
  async fetch() {
    const data = await fetchJson<Data>(FEED);
    const { meta, models, coverage, task_types: types } = data;
    const fields = data.fields.filter(f => f.key !== 'overall');
    const categories = [...fields, ...types];
    if (meta.title !== 'SCI-AGENT-EXAM' || meta.n_tasks !== 120 || meta.n_fields !== 11 || meta.n_task_types !== 7 ||
        meta.pass_threshold !== 0.95 || meta.harness !== 'Claude Code (high effort)' ||
        meta.combined_formula !== 'Combined = 0.55·Programmatic + 0.45·LLM-Judge')
      throw new Error('Sci-Agent-Exam protocol changed');
    const ids = new Set(models.map(m => m.id));
    if (models.length < 10 || ids.size !== models.length || meta.n_models !== models.length ||
        new Set(models.map(m => m.name)).size !== models.length || roster.some(id => !ids.has(id)) ||
        fields.length !== 11 || types.length !== 7 || new Set(categories.map(c => c.key)).size !== 18 ||
        data.fields.length !== 12 || data.fields.find(c => c.key === 'overall')?.n !== 120 ||
        fields.reduce((n, f) => n + f.n, 0) !== 120 || categories.some(c => !c.label || !(c.n > 0)) ||
        fields.some(f => types.some(t => !Number.isInteger(coverage[f.key][t.key]) || coverage[f.key][t.key] < 0) ||
          types.reduce((n, t) => n + coverage[f.key][t.key], 0) !== f.n) ||
        types.some(t => fields.reduce((n, f) => n + coverage[f.key][t.key], 0) !== t.n))
      throw new Error('Incomplete Sci-Agent-Exam board');
    board.parts = Object.fromEntries(categories.map(c => [c.key, c.label]));
    return data.models.map(({ id, name, cost }) => {
      const scores = data.scores[id];
      const overall = scores.overall;
      if (!name || !id || !overall || Object.keys(scores).length !== 19 ||
          ![cost.usd, cost.out_tok, cost.turns, cost.min, cost.usd_med, cost.dpp].every(v => Number.isFinite(v) && v >= 0) ||
          overall.cost !== cost.usd || overall.tok !== cost.out_tok || overall.turn !== cost.turns)
        throw new Error('Sci-Agent-Exam model or cost mismatch');
      const parts = Object.fromEntries(categories.map(c => [c.key, pct(scores[c.key].c)]));
      return { model: name, score: pct(overall.c), cost: cost.usd, tokens: cost.out_tok,
        metrics: { ...parts, programmatic: pct(overall.p), llmJudge: pct(overall.j), passRateAt95PercentThreshold: pct(overall.r),
          turns: cost.turns, latency: cost.min * 60, medianCost: cost.usd_med, costPerPoint: cost.dpp } };
    });
  },
};
export default board;
