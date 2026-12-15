// The website adds Gemini 4 Neon to the eight setups reported in Table 2.
// Only the public setup aggregates are read. No task descriptions or example outputs.
import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://mini-frontier-lab.ai/';
type Summary = {
  graded: number; resolved: number; failed: number; progress: number; best_progress: number; pass_rate: number; agent_h: number;
};
type Setup = {
  id: string; model: string; name: string; family: string; effort: string; harness: string; rank: number;
  tasks_planned: number; tasks_graded: number; trials_per_task: number; trials_graded: number; pending_runs: number;
  progress: number; progress_tasks: number; progress_ci95: number; resolve: number; resolve_rate: number;
  pass2: number; tasks_resolved: number; best_tiers: Record<string, number>; bars_hit: Record<string, number>;
  agent_h_median: number; agent_h_total: number; hours_per_run: number; turns_per_run: number; tool_calls_per_run: number;
  tokens_per_run: number; tokens_in_per_run: number; tokens_cached_per_run: number; tokens_out_per_run: number;
  cost_per_run: number; cost_total: number; per_task: Record<string, Summary>;
};
const stats: Record<string, BoardStat> = {
  rank: { name: 'Published rank', unit: 'count', better: 'lower' },
  passAt2: { name: 'Frontier rate, pass@2', unit: '%', better: 'higher' },
  progress: { name: 'Frontier score', unit: '%', better: 'higher', note: 'Share of the gap from baseline to the Frontier that the agent closed.' },
  progressCi95: { name: 'Frontier score 95% half-width', unit: '%' },
  reached: { name: 'Trials reaching the Frontier', unit: 'count', better: 'higher' },
  gradedTasks: { name: 'Tasks with a grade', unit: 'count' },
  gradedTrials: { name: 'Graded trials', unit: 'count' },
  medianHours: { name: 'Median agent time per trial', unit: 'hours', better: 'lower' },
  agentHours: { name: 'Total agent time', unit: 'hours', better: 'lower' },
  hours: { name: 'Mean agent time per trial', unit: 'hours', better: 'lower' },
  turns: { name: 'Mean turns per trial', unit: 'count' },
  calls: { name: 'Mean tool calls per trial', unit: 'count' },
  totalTokens: { name: 'Mean tokens per trial', unit: 'tokens', better: 'lower' },
  inputTokens: { name: 'Mean input tokens per trial including cache reads', unit: 'tokens' },
  cachedTokens: { name: 'Mean cached tokens per trial', unit: 'tokens' },
  totalCost: { name: 'Total cost at list prices', unit: 'usd', better: 'lower' },
};
const tiers = ['Start', 'Working', 'Strong', 'Frontier', 'no tier'];
for (const tier of tiers) {
  const name = tier === 'no tier' ? 'Untiered tasks' : 'Best tier was ' + tier;
  stats['best' + tier.replace(' ', '')] = { name, unit: 'count' };
}
for (const bar of ['Working', 'Strong', 'Frontier'])
  stats['reached' + bar] = { name: 'Tasks reaching ' + bar, unit: 'count', better: 'higher' };

// Paper p. 6 Table 2, https://mini-frontier-lab.ai/paper/mini-frontier-lab.pdf.
// Median turns and input / output tokens in millions, only for the matching release.
const paper: Record<string, [number, number, number]> = {
  'claude-5-2-fable-claude-code': [398, 40.6, 0.83],
  'gpt-6-2-astra-codex': [837, 133, 0.65],
  'claude-5-5-opus-claude-code': [258, 75.6, 0.25],
  'gpt-6-1-sol-codex': [266, 33.2, 0.43],
  'gpt-6-astra-codex': [518, 69.6, 0.41],
  'gemini-4-carbon-antigravity': [229, 85.2, 0.23],
  'gemini-3-8-flash-antigravity': [427, 98.8, 0.12],
  'grok-4-7-grok-build': [147, 25.0, 0.14],
};
function pct(v: number) {
  if (!Number.isFinite(v) || v < 0 || v > 1) throw new Error('Bad Mini-Frontier-Lab fraction');
  return 100 * v;
}
const board: Leaderboard = {
  benchmark: 'mini-frontier-lab', url: feed, feed, harnesses: 'system',
  terms: 'The public Mini-Frontier-Lab leaderboard and report publish aggregate results for each agent.',
  headline: 'Frontier rate is pass@1 across 29 tasks, with two trials per task on one eight-GPU node. Pass@2 and Frontier score break ties.',
  stats,
  async fetch() {
    const html = await fetchText(feed);
    const main = html.match(/<script\b[^>]*\bsrc="(\.\/assets\/site-[\w-]+\.js)"/)?.[1];
    const data = html.match(/<link rel="modulepreload"[^>]* href="(\.\/assets\/site-[\w-]+\.js)"/)?.[1];
    if (!main || !data || main === data) throw new Error('Missing Mini-Frontier-Lab assets');
    const labels = await fetchText(new URL(main, feed).href);
    const source = await fetchText(new URL(data, feed).href);
    if (!labels.includes('Frontier rate (pass@1): for each task') || !labels.includes('ties go to pass@2, then the Frontier score') ||
        !source.includes('benchmark:{runs_per_task:2,tasks:29,') || !source.includes('ct(e.resolve_rate)') ||
        !source.includes('ct(e.pass2)') || !source.includes('ct(e.progress)') || !source.includes('Math.round(e.resolve*a)'))
      throw new Error('Check Mini-Frontier-Lab release');
    const at = source.indexOf('setups:[{id:');
    const end = source.indexOf('],eval_tasks:', at);
    if (at < 0 || at !== source.lastIndexOf('setups:[{id:') || end < at) throw new Error('Missing or ambiguous setup data');
    const raw = source.slice(at + 'setups:'.length, end + 1);
    // Minified literals only. No interpolation, function calls or other expressions.
    if (!/^[A-Za-z0-9 #_\x60".,:!\[\]{}-]+$/.test(raw)) throw new Error('Unknown Mini-Frontier-Lab literal');
    const literal = raw.replace(/\x60([a-zA-Z0-9 #.-]+)\x60/g, '"$1"')
      .replace(/:\.(\d+)/g, ':0.$1').replace(/:!0/g, ':true').replace(/:!1/g, ':false');
    const setups = jsLiteral<Setup[]>(literal, 0);
    const meta = jsLiteral<{ agents: number; runs: number; frontier_runs: number; pending_runs: number }>(
      source.slice(source.indexOf('benchmark:{runs_per_task:2,tasks:29,') + 'benchmark:'.length).replaceAll('\x60', '"'), 0);
    if (meta.agents !== setups.length || meta.runs !== 58 * meta.agents || meta.pending_runs !== 0)
      throw new Error('Incomplete Mini-Frontier-Lab study');
    const includePaper = createHash('sha256').update(raw).digest('hex') === '609857c1baf8d83cdafad662045fb422319dc2f75b8d7d8e502858aba7ffcf79';
    const measures = { ...stats };
    if (includePaper) {
      measures.medianTurns = { name: 'Median turns per trial', unit: 'count' };
      measures.medianInput = { name: 'Median input tokens per trial', unit: 'millions' };
      measures.medianOutput = { name: 'Median output tokens per trial', unit: 'millions' };
    }
    const parts: Record<string, BoardPart> = {};
    const ids = Object.keys(setups[0].per_task);
    if (ids.length !== 29 || new Set(ids.map(id => id.slice(0, 5))).size !== 29) throw new Error('Check task roster');
    const rows = setups.map(s => {
      const tasks = Object.values(s.per_task);
      const solved = tasks.reduce((n, t) => n + t.resolved, 0);
      if (!s.effort || !s.harness || !s.name || s.tasks_planned !== 29 || s.progress_tasks !== 29 ||
          s.trials_per_task !== 2 || s.pending_runs !== 0 || tasks.length !== 29 ||
          tasks.filter(t => t.graded > 0).length !== s.tasks_graded || tasks.reduce((n, t) => n + t.graded, 0) !== s.trials_graded ||
          s.tasks_resolved !== tasks.filter(t => t.resolved > 0).length || s.tasks_resolved !== s.bars_hit.Frontier ||
          solved !== s.resolve * 2 || Math.abs(s.resolve_rate - solved / 58) > 1e-12 ||
          Math.abs(s.pass2 - s.tasks_resolved / 29) > 1e-12 ||
          Math.abs(s.progress - tasks.reduce((n, t) => n + t.progress, 0) / 29) > 1e-12)
        throw new Error('Mini-Frontier-Lab trial totals disagree');
      const metrics: Record<string, number> = {
        rank: s.rank, passAt2: pct(s.pass2), progress: pct(s.progress), progressCi95: pct(s.progress_ci95),
        reached: Math.round(s.resolve * 2), gradedTasks: s.tasks_graded, gradedTrials: s.trials_graded,
        medianHours: s.agent_h_median, agentHours: s.agent_h_total, hours: s.hours_per_run, turns: s.turns_per_run,
        calls: s.tool_calls_per_run, totalTokens: s.tokens_per_run, inputTokens: s.tokens_in_per_run,
        cachedTokens: s.tokens_cached_per_run, totalCost: s.cost_total,
      };
      for (const tier of tiers) metrics['best' + tier.replace(' ', '')] = s.best_tiers[tier];
      for (const bar of ['Working', 'Strong', 'Frontier']) metrics['reached' + bar] = s.bars_hit[bar];
      if (includePaper && paper[s.id]) [metrics.medianTurns, metrics.medianInput, metrics.medianOutput] = paper[s.id];
      for (const id of ids) {
        const t = s.per_task[id];
        const key = id.slice(0, 5);
        if (!t || !/^mfl\d\d-/.test(id) || t.graded + t.failed !== 2 || t.resolved > t.graded ||
            t.pass_rate !== t.resolved / 2 || t.best_progress < t.progress)
          throw new Error('Mini-Frontier-Lab task totals disagree');
        parts[key] = { name: key, group: 'Task', note: 'Frontier rate across two trials.' };
        metrics[key] = pct(t.pass_rate);
        for (const [suffix, label, value, unit, better] of [
          ['Progress', 'Frontier score', pct(t.progress), '%', 'higher'],
          ['Best', 'best Frontier score', pct(t.best_progress), '%', 'higher'],
          ['Hours', 'mean agent time', t.agent_h, 'hours', 'lower'],
          ['Graded', 'graded trials', t.graded, 'count', undefined],
          ['Failed', 'failed trials', t.failed, 'count', 'lower'],
          ['Resolved', 'trials reaching the Frontier', t.resolved, 'count', 'higher'],
        ] as const) {
          measures[key + suffix] = { name: key + ' ' + label, unit, better };
          metrics[key + suffix] = value;
        }
      }
      if (![s.cost_per_run, s.tokens_out_per_run, ...Object.values(metrics)].every(v => Number.isFinite(v) && v >= 0))
        throw new Error('Invalid Mini-Frontier-Lab metrics');
      const model = s.family === 'anthropic' && /^(Fable|Opus) /.test(s.name) ? 'Claude ' + s.name : s.name;
      return { model: guardFrontierSnapshot(model), setting: s.effort, harness: s.harness, score: pct(s.resolve_rate),
        trials: s.trials_per_task, tokens: s.tokens_out_per_run, cost: s.cost_per_run, metrics };
    });
    if (rows.reduce((n, r) => n + r.metrics.reached, 0) !== meta.frontier_runs) throw new Error('Check Frontier run counts');
    board.stats = measures;
    board.parts = parts;
    return checkedRows(rows, 9, 'Mini-Frontier-Lab');
  },
};
export default board;
