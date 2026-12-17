// Abundant AI's FrontierRSI v1.1 board. Read data.js as JSON, never as executable code.
// The launch had two trials per task. The current board averages four, including failed trials.
// https://www.abundant.ai/blog/frontier-rsi and the site's app.js describe the fixed calibration.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://frontier-rsi.org/';
const TRIALS = 4;
interface Trial { reward: number; status: string; invalid?: string }
interface Run { model: string; harness: string; effort: string; avg: number; trials: Trial[] }
interface Task { id: string; category: string; anchor_from: string; models: Run[] }
interface Cost {
  total_usd: number; tasks_with_cost: number; tasks_imputed: number;
  trials_without_cost: number; estimated: number; rebuilt: number;
}
interface Data {
  categories: { id: string }[];
  tasks: Task[];
  models: Record<string, { cost: Cost }>;
  stats: { tasks: number; agent_trials: number; models: number };
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const pct = (x: number) => Math.round(x * 1e4) / 100;
const boundedCount = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('FrontierRSI: check ' + field);
}

// A change to the set of tasks, their research areas or the reference trials changes the comparison.
const areas: Record<string, string[]> = {
  pretrain: ['model-shape-efficiency', 'language-model-optimizer', 'training-objective-design',
    'long-sequence-computation', 'speculative-draft-training'],
  posttrain: ['pt-multifile-numpy-rl-qwen3-4b', 'pt-multifile-scipy-rl-qwen3-4b', 'pt-chained-rl-qwen3-4b',
    'pt-interfaceport-easy-rl-qwen3-4b', 'pt-multifile-rl-qwen3-4b', 'bfcl-harness', 'swe-bench-harness',
    'webarena-verified-harness'],
  inference: ['bulk-inference', 'cache-aware-replica-routing', 'separated-prefill-and-decode',
    'adaptive-prefill-chunking', 'branch-sharing-generation'],
  kernels: ['kernel-parameter-update', 'kernel-masked-attention', 'kernel-causal-attention',
    'kernel-independent-matrix-workload', 'kernel-projected-state-attention', 'kernel-fragmented-state-attention',
    'kernel-rectangular-matrix-workload', 'kernel-single-query-attention', 'kernel-logit-selection'],
};
const recalibrated = new Set(['bulk-inference', 'separated-prefill-and-decode', 'speculative-draft-training',
  ...areas.posttrain.filter(id => id.startsWith('pt-'))]);

export function frontierRows(js: string): LeaderboardRow[] {
  const match = js.match(/^\s*window\.FRSI\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
  check(match, 'window.FRSI');
  const d: Data = JSON.parse(match[1]);
  const models = Object.keys(d.models);
  const tasks = d.tasks.length;
  const runs = tasks * TRIALS;
  const categories = new Set(d.categories.map(c => c.id));
  check(categories.size === 4 && d.categories.length === 4 && Object.keys(areas).every(k => categories.has(k)), 'areas');
  check(tasks === 27 && new Set(d.tasks.map(t => t.id)).size === tasks && d.stats.tasks === tasks, 'tasks');
  check(models.length >= 18 && d.stats.models === models.length && d.stats.agent_trials === models.length * runs, 'coverage');
  for (const t of d.tasks) {
    check(categories.has(t.category) && areas[t.category].includes(t.id), 'area for ' + t.id);
    check(t.anchor_from === (recalibrated.has(t.id) ? 'v1.1' : 'v1'), 'calibration for ' + t.id);
    check(t.models.length === models.length && new Set(t.models.map(r => r.model)).size === models.length &&
      t.models.every(r => Object.hasOwn(d.models, r.model)), 'model roster for ' + t.id);
  }
  return models.map(model => {
    const results = d.tasks.map(t => t.models.find(r => r.model === model)!);
    const { harness, effort } = results[0];
    check(model.trim() && harness?.trim() && effort?.trim() &&
      results.every(r => r.harness === harness && r.effort === effort), 'configuration for ' + model);
    const metrics: Record<string, number> = {};
    for (const [i, r] of results.entries()) {
      const id = d.tasks[i].id;
      check(r.trials.length === TRIALS && r.trials.every(t =>
        (t.status === 'success' || t.status === 'failed') &&
        Number.isFinite(t.reward) && t.reward >= 0 && t.reward <= 1 &&
        ((t.status === 'success' && !t.invalid) || t.reward === 0)), 'trials for ' + model + '/' + id);
      check(Number.isFinite(r.avg) && Math.abs(mean(r.trials.map(t => t.reward)) - r.avg) < 1e-9,
        'avg@4 for ' + model + '/' + id);
      metrics['task:' + id] = pct(r.avg);
    }
    for (const area of categories) {
      metrics['area:' + area] = pct(mean(results.filter((_, i) => d.tasks[i].category === area).map(r => r.avg)));
    }
    const c = d.models[model].cost;
    check(Number.isFinite(c.total_usd) && c.total_usd >= 0 &&
      [c.estimated, c.rebuilt, c.trials_without_cost].every(n => boundedCount(n, runs)) &&
      [c.tasks_with_cost, c.tasks_imputed].every(n => boundedCount(n, tasks)) &&
      c.tasks_with_cost + c.tasks_imputed === tasks, 'cost coverage for ' + model);
    return {
      model, harness, setting: effort, trials: TRIALS, score: pct(mean(results.map(r => r.avg))),
      cost: c.total_usd, preserveCostPrecision: true,
      metrics: { ...metrics, estimated: c.estimated, rebuilt: c.rebuilt, withoutCost: c.trials_without_cost,
        withCost: c.tasks_with_cost, imputed: c.tasks_imputed },
    };
  });
}

const board: Leaderboard = {
  benchmark: 'frontier-rsi',
  harnesses: 'system',
  reference: ['mini-swe-agent'],
  url: SITE,
  feed: `${SITE}data.js (window.FRSI: every task's trials per model)`,
  terms: 'The site sets no robots.txt rules or terms. Results are credited to Abundant AI.',
  costPer: 'run',
  aliases: { 'Muse Wonder 1.0': 'muse-wonder' },
  stats: {
    estimated: { name: 'Trials with estimated costs', unit: 'count' },
    rebuilt: { name: 'Trials with reconstructed costs', unit: 'count' },
    withoutCost: { name: 'Trials missing cost data', unit: 'count' },
    withCost: { name: 'Tasks with cost data', unit: 'count' },
    imputed: { name: 'Tasks with imputed costs', unit: 'count', note: 'Abundant filled in the cost of these tasks when the original data was missing.' },
  },
  parts: {
    'area:pretrain': { name: 'Pre-training', group: 'Research area', note: 'Optimizers, objectives, architectures and training of draft models, scored on held-out loss or latency.' },
    'area:posttrain': { name: 'Post-train and harness', group: 'Research area', note: 'Design RL data that teaches a small model multi-step coding, or improve the harness around a fixed worker model.' },
    'area:inference': { name: 'Inference and serving', group: 'Research area', note: 'Scheduling, routing, caching and batching for frozen-model serving, with exact greedy outputs.' },
    'area:kernels': { name: 'Kernels', group: 'Research area', note: 'Fast, numerically correct H100 kernels for attention, matrix products and sampling.' },
    'task:model-shape-efficiency': { name: 'Choose a transformer shape', group: 'Task', note: 'Pick transformer dimensions that minimize decode time for a fixed workload while meeting accuracy limits.' },
    'task:language-model-optimizer': { name: 'Design the optimizer', group: 'Task', note: 'Improve the parameter-update rule for a language model trained from scratch, to minimize held-out next-token loss.' },
    'task:training-objective-design': { name: 'Design the training objective', group: 'Task', note: 'Improve the training computation and objective of a fixed architecture, to minimize held-out next-token loss.' },
    'task:long-sequence-computation': { name: 'Speed up long-context attention', group: 'Task', note: 'Cut full-forward latency on 2K to 16K-token contexts while preserving causal attention and model quality.' },
    'task:speculative-draft-training': { name: 'Train a speculative draft model', group: 'Task', note: 'Train a small proposal model in 30 minutes that speeds up exact greedy decoding of frozen Qwen3-8B.' },
    'task:pt-multifile-numpy-rl-qwen3-4b': { name: 'RL data: NumPy bug fixing', group: 'Task', note: 'Design RL training data so that a fixed GRPO run teaches Qwen3-4B to fix bugs in multi-file NumPy projects.' },
    'task:pt-multifile-scipy-rl-qwen3-4b': { name: 'RL data: SciPy bug fixing', group: 'Task', note: 'Design RL training data so that a fixed GRPO run teaches Qwen3-4B to fix bugs in multi-file SciPy projects.' },
    'task:pt-chained-rl-qwen3-4b': { name: 'RL data: chained bugs', group: 'Task', note: 'Design RL training data that teaches Qwen3-4B to find and fix bugs that only show up one after another, over many tool calls.' },
    'task:pt-interfaceport-easy-rl-qwen3-4b': { name: 'RL data: interface porting', group: 'Task', note: 'Design RL training data that teaches Qwen3-4B to update callers after a module is rewritten to a new interface.' },
    'task:pt-multifile-rl-qwen3-4b': { name: 'RL data: multi-file bug fixing', group: 'Task', note: 'Design RL training data so that a fixed GRPO run teaches Qwen3-4B to fix bugs in multi-file Python projects with tools.' },
    'task:bfcl-harness': { name: 'Harness: BFCL v4 multi-turn', group: 'Task', note: 'Improve a reusable function-calling harness so a fixed worker model succeeds on unseen multi-turn BFCL v4 conversations.' },
    'task:swe-bench-harness': { name: 'Harness: SWE-bench Verified', group: 'Task', note: 'Improve a reusable repository-repair harness so a fixed worker model resolves unseen SWE-bench Verified issues.' },
    'task:webarena-verified-harness': { name: 'Harness: WebArena-Verified', group: 'Task', note: 'Improve a reusable web-agent harness so a fixed worker model completes unseen tasks on self-hosted websites.' },
    'task:bulk-inference': { name: 'Bulk inference', group: 'Task', note: 'Minimize the wall-clock time to generate responses for a large prompt collection with a frozen model, with exact outputs.' },
    'task:cache-aware-replica-routing': { name: 'Cache-aware replica routing', group: 'Task', note: 'Route requests across two model replicas with local prefix caches to minimize mean response latency.' },
    'task:separated-prefill-and-decode': { name: 'Disaggregated prefill and decode', group: 'Task', note: 'Split prompt processing and token generation across two GPUs to minimize the duration of a request stream.' },
    'task:adaptive-prefill-chunking': { name: 'Schedule prefill and decode', group: 'Task', note: 'Schedule prompt and generation work on one GPU to maximize output tokens per second within streaming latency limits.' },
    'task:branch-sharing-generation': { name: 'Shared-prompt branch generation', group: 'Task', note: 'Generate many continuations that share a long prompt as fast as possible, with exact greedy outputs.' },
    'task:kernel-parameter-update': { name: 'AdamW parameter update', group: 'Task', note: 'A fast AdamW optimizer kernel that updates 8 to 15 parameter tensors of up to 8 million elements each.' },
    'task:kernel-masked-attention': { name: 'Block-masked attention, forward and backward', group: 'Task', note: 'A fast block-sparse attention kernel for both passes, with 10% to 40% mask density.' },
    'task:kernel-causal-attention': { name: 'Causal attention, forward and backward', group: 'Task', note: 'A fast causal attention kernel for both the forward and backward passes, across 256 to 8,192 tokens.' },
    'task:kernel-independent-matrix-workload': { name: 'Grouped matrix products', group: 'Task', note: 'One fast kernel for a group of 2 to 64 independent matrix products of different sizes.' },
    'task:kernel-projected-state-attention': { name: 'Latent-projected attention', group: 'Task', note: 'Attention over a projected latent state, for batches of 1 to 32 and contexts up to 32,768 tokens.' },
    'task:kernel-fragmented-state-attention': { name: 'Paged attention', group: 'Task', note: 'Attention that reads keys and values through a page table, for contexts of 512 to 32,768 tokens.' },
    'task:kernel-rectangular-matrix-workload': { name: 'Rectangular matrix products', group: 'Task', note: 'A matrix-product plan that stays fast on highly rectangular shapes from 64 to 8,192.' },
    'task:kernel-single-query-attention': { name: 'Single-query decode attention', group: 'Task', note: 'Attention for one query over a long context of up to 65,536 tokens.' },
    'task:kernel-logit-selection': { name: 'Top-k and top-p sampling', group: 'Task', note: 'A fast sampling kernel with top-k, top-p and temperature over vocabularies of up to 131,072 tokens.' },
  },
  async fetch() {
    return frontierRows(await fetchText(SITE + 'data.js'));
  },
};
export default board;
