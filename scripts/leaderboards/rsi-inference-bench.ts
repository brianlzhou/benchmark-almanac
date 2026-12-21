// RSI-Inference Bench ranks coding agents by a category-weighted Bradley-Terry rating on the Elo scale.
// Read Apple's joint leaderboard, task scores and run statistics embedded in its published HTML.
import { createHash } from 'node:crypto';
import type { Leaderboard, BoardPart } from './types.ts';
import { jsonAfter } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://apple-aiml-research.github.io/ml-rsi-inference-bench/';
interface Agent {
  name: string; rank: number; complete: boolean; rating: number; ms: number; opt: number; ms_lo: number; ms_hi: number; opt_lo: number; opt_hi: number;
  runs: { all: { n: number; cost?: {mean: number}; tok_out?: {mean: number}; hours?: {mean: number} } };
}
interface Task {
  id: string; title: string; track: string; engine: string; variant: string | null;
  results: { agent: string; pass_at_1?: number; speedup?: number }[];
}

interface Release {
  schema: string; snapshot: { utc: string }; tasks: Task[]; results_scored: number;
  joint: { agent: string; rating: number; rank: number; complete: boolean }[];
  rating: { name: string; mean: number; model_support_tie_break: string; weights: Record<string, number>; pair_comparisons: number };
}

const board: Leaderboard = {
  benchmark: 'rsi-inference-bench', url: feed, feed,
  terms: 'The repository uses the Apple Sample Code License. The leaderboard domain returns 404 for robots.txt.',
  headline: 'Apple’s December 18, 2026 snapshot rates 22 agents across 37 tasks. The earlier table preserves the separate December 16 comparison of 20 agents.',
  headlineFromFeed: true,
  stats: {
    steps: { name: 'Mean steps', unit: 'count', better: 'lower' },
    hours: { name: 'Mean run hours', unit: 'hours', better: 'lower' },
  },
  async fetch() {
    const html = (await fetchText(feed, { redirect: 'error' })).replace(/([:,\[])(-?)\.(\d)/g, (_, prefix, sign, digit) => prefix + sign + '0.' + digit);
    // Apple assigns OV a second time as a function. Only the object literal holds data.
    const literals = [...html.matchAll(/\bwindow\.(OV|RSI_LEADERBOARD|STEPS)\s*=\s*\{/g)];
    for (const marker of ['window.OV=', 'window.RSI_LEADERBOARD=', 'window.STEPS=']) {
      const matches = literals.filter(m => m[0].replace(/\s/g, '') === marker + '{');
      if (matches.length !== 1 || matches[0].index !== html.indexOf(marker)) {
        throw new Error('RSI-Inference: ambiguous data in ' + marker);
      }
    }
    const overview = jsonAfter<{agents: Agent[]; snapshot: string}>(html, 'window.OV=');
    const { agents, snapshot } = overview;
    const data = jsonAfter<Release>(html, 'window.RSI_LEADERBOARD=');
    const { tasks, rating, joint } = data;
    const steps = jsonAfter<{agents: Record<string, {mean: number}>}>(html, 'window.STEPS=');
    const parts: Record<string, BoardPart> = {
      ms: { name: 'Day-0 Model Support', unit: '%' }, opt: { name: 'Inference Optimization', unit: 'speedup' },
    };
    // The two published views must agree on the cohort, snapshot and rating.
    const roster = new Map(joint.map(r => [r.agent, r]));
    const weights = rating.weights;
    if (data.schema !== 'rsi-inference-leaderboard/1' || snapshot !== data.snapshot.utc ||
        rating.name !== 'Category-weighted Bradley-Terry rating on the Elo scale' ||
        rating.mean !== 1500 || rating.model_support_tie_break !== 'f2p' ||
        weights.model_support !== 0.25 || weights.throughput_optimization !== 0.5 ||
        weights.regression !== 0.25 || Object.keys(weights).length !== 3 ||
        agents.length !== 22 || agents.length !== joint.length || roster.size !== agents.length ||
        rating.pair_comparisons !== 8547 || joint.some((r, i) => r.rank !== i + 1) ||
        new Set(agents.map(a => a.name)).size !== agents.length ||
        tasks.length !== 37 || data.results_scored !== agents.length * tasks.length) {
      throw new Error('RSI-Inference: changed rating or incomplete release');
    }
    if (new Set(tasks.map(t => t.id)).size !== tasks.length ||
        tasks.some(t => t.results.length !== agents.length ||
          new Set(t.results.map(r => r.agent)).size !== agents.length ||
          t.results.some(r => !roster.has(r.agent)))) throw new Error('RSI-Inference: changed task coverage');
    const rows = agents.map(a => {
      const published = roster.get(a.name);
      if (!a.name || a.complete !== true || published?.complete !== true || published.rating !== a.rating || published.rank !== a.rank ||
          ![a.rating, a.ms, a.opt, a.ms_lo, a.ms_hi, a.opt_lo, a.opt_hi, a.runs.all.cost?.mean,
            a.runs.all.tok_out?.mean, a.runs.all.hours?.mean, steps.agents[a.name]?.mean].every(Number.isFinite) ||
          a.ms_lo > a.ms || a.ms > a.ms_hi || a.opt_lo > a.opt || a.opt > a.opt_hi) {
        throw new Error('Incomplete joint rating for ' + a.name);
      }
      const metrics: Record<string, number> = { ms: a.ms * 100, opt: a.opt, msLow: 100 * a.ms_lo, msHigh: 100 * a.ms_hi,
        optLow: a.opt_lo, optHigh: a.opt_hi };
      if (steps.agents[a.name]) metrics.steps = steps.agents[a.name].mean;
      if (a.runs.all.hours) metrics.hours = a.runs.all.hours.mean;
      for (const task of tasks) {
        const support = task.track === 'model_support';
        parts[task.id] = { name: [task.title, task.engine, task.variant].filter(Boolean).join(': '),
          group: support ? 'Day-0 Model Support' : 'Inference Optimization', unit: support ? '%' : 'speedup' };
        const entry = task.results.find(r => r.agent === a.name);
        const value = support ? entry?.pass_at_1 : entry?.speedup;
        if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('Missing RSI-Inference task score');
        metrics[task.id] = value * (support ? 100 : 1);
      }
      return { model: a.name, score: a.rating, cost: a.runs.all.cost?.mean, tokens: a.runs.all.tok_out?.mean, metrics };
    });
    // Apple changed all 20 earlier ratings. Preserve the current comparison before accepting a new fit.
    // Pin the three data objects from Apple commit 2bd0e7a9b73b9ab5bc2bd7599c3ebcd633f3cc99.
    const reviewed = [data, overview, steps];
    if (createHash('sha256').update(JSON.stringify(reviewed)).digest('hex') !==
        'bdbbd54326a04f45006dbbe296ac423c9c93bf0468c2a95aec02c9ed46e169eb') {
      throw new Error('RSI-Inference: review and preserve the previous comparison before replacing results');
    }
    board.parts = parts;
    return rows;
  },
};
export default board;
