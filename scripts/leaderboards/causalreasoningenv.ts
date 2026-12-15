// CausalReasoningEnv (Prime Intellect environment): causal DAG reasoning with Method Validity, Set Validity,
// Process Correctness, and composite Reward (0–1). Transcribed from plots/eval_results/eval_summary_chart.png
// inside the latest environment package tarball (2 passes, guarded by exact PNG SHA-256).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const SLUG = 'irfanjamil/CausalReasoningEnv';
const FEED = `https://api.primeintellect.ai/api/v1/environmentshub/${SLUG}/@latest`;
const CHART_PATH = 'plots/eval_results/eval_summary_chart.png';
const SHA256 = 'b957ecc5fa689b7b13e8ad7366f21f649da5df6b25276ac50d19e4188fb06b83';

const ROWS: LeaderboardRow[] = [
  {
    model: 'qwen/qwen3-30b-a3b-instruct',
    score: 0.525,
    metrics: { methodValidity: 0.553, setValidity: 0.47, processCorrectness: 0.442 },
  },
  {
    model: 'qwen/qwen3-30b-a3b-thinking',
    score: 0.654,
    metrics: { methodValidity: 0.68, setValidity: 0.607, processCorrectness: 0.561 },
  },
  {
    model: 'openai/gpt-4.1-mini',
    score: 0.795,
    metrics: { methodValidity: 0.87, setValidity: 0.743, processCorrectness: 0.706 },
  },
  {
    model: 'qwen/qwen3-30b-a3b-instruct',
    score: 0.899,
    setting: 'RLFT',
    metrics: { methodValidity: 0.947, setValidity: 0.87, processCorrectness: 0.853 },
  },
  {
    model: 'qwen/qwen3-30b-a3b-thinking',
    score: 0.956,
    setting: 'RLFT',
    metrics: { methodValidity: 0.977, setValidity: 0.94, processCorrectness: 0.94 },
  },
  {
    model: 'openai/gpt-5.1-codex',
    score: 0.971,
    metrics: { methodValidity: 0.983, setValidity: 0.963, processCorrectness: 0.958 },
  },
];

const board: Leaderboard = {
  benchmark: 'causalreasoningenv',
  static: 'paper',
  url: `https://app.primeintellect.ai/dashboard/environments/${SLUG}`,
  feed: `${FEED} (${CHART_PATH})`,
  headline: 'Composite Reward score (0–1)',
  terms: 'Published on Prime Intellect Environments Hub; environment license and Prime Intellect terms of service apply.',
  parts: {
    methodValidity: { name: 'Method Validity', group: 'Component' },
    setValidity: { name: 'Set Validity', group: 'Component' },
    processCorrectness: { name: 'Process Correctness', group: 'Component' },
  },
  async fetch() {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const png = execFileSync('tar', ['-xzOf', '-', CHART_PATH], { input: archive });
    const actual = createHash('sha256').update(png).digest('hex');
    if (actual !== SHA256) throw new Error(`CausalReasoningEnv chart changed (${actual}): transcribe again`);
    return checked(
      ROWS.map((r) => ({ ...r, metrics: r.metrics ? { ...r.metrics } : undefined })),
      6,
    );
  },
};

export default board;
