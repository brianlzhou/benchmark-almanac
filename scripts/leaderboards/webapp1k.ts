// WebApp1K: practical full-stack web application code generation benchmark across 1,000 test cases.
// Reads results.csv directly from the official Hugging Face Space and computes unbiased pass@1 (%)
// plus pass@5 and pass@10 using the exact estimator in app.py.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { guardUndated } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://huggingface.co/spaces/onekq-ai/WebApp1K-models-leaderboard';
const FEED = 'https://huggingface.co/spaces/onekq-ai/WebApp1K-models-leaderboard/raw/main/results.csv';

function passAtK(n: number, c: number, k: number): number | undefined {
  if (n < k) return undefined;
  if (n - c < k) return 1;
  let prod = 1;
  for (let i = n - c + 1; i <= n; i++) prod *= 1 - k / i;
  return 1 - prod;
}

const board: Leaderboard = {
  benchmark: 'webapp1k',
  url: URL,
  feed: FEED,
  terms: 'Public evaluation results CSV hosted in the official onekq-ai/WebApp1K-models-leaderboard Hugging Face Space.',
  aliases: {
    'claude-3.5-sonnet-20240620': 'claude-3-5-sonnet',
    'claude-3.5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'llama-v3-70b-instruct': 'llama-3-70b',
    'llama-v3-8b-instruct': 'llama-3-8b',
    'llama-v3p1-405b-instruct': 'llama-3-1-405b',
    'llama-v3p1-70b-instruct': 'llama-3-1-70b',
    'llama-v3p1-8b-instruct': 'llama-3-1-8b',
    'llama-v3p3-70b-instruct': 'llama-3-3-70b',
    'mixtral-8x22b-instruct': 'mixtral-8x22b',
    'mixtral-8x7b-instruct': 'mixtral-8x7b',
    'qwen2p5-72b-instruct': 'qwen2-5-72b',
    'qwen2p5-coder-32b-instruct': 'qwen2-5-coder-32b',
  },
  stats: {
    passAt5: { name: 'pass@5', unit: '%', better: 'higher' },
    passAt10: { name: 'pass@10', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = parseCsv(await fetchText(FEED));
    if (csv.length < 1000) throw new Error(`WebApp1K results.csv too short: ${csv.length}`);
    const byModel = new Map<string, { p1: number[]; p5: number[]; p10: number[] }>();
    for (const r of csv) {
      const m = (r['Model'] ?? '').trim();
      const runs = Number(r['Runs']);
      const succ = Number(r['Successes']);
      if (!m || !Number.isFinite(runs) || !Number.isFinite(succ) || runs <= 0) continue;
      let acc = byModel.get(m);
      if (!acc) {
        acc = { p1: [], p5: [], p10: [] };
        byModel.set(m, acc);
      }
      const v1 = passAtK(runs, succ, 1);
      const v5 = passAtK(runs, succ, 5);
      const v10 = passAtK(runs, succ, 10);
      if (v1 !== undefined) acc.p1.push(v1);
      if (v5 !== undefined) acc.p5.push(v5);
      if (v10 !== undefined) acc.p10.push(v10);
    }
    const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10000) / 100;
    const rows: LeaderboardRow[] = [];
    for (const [rawModel, acc] of byModel) {
      if (acc.p1.length < 500) continue;
      const metrics: Record<string, number> = {};
      if (acc.p5.length === acc.p1.length) metrics.passAt5 = avg(acc.p5);
      if (acc.p10.length === acc.p1.length) metrics.passAt10 = avg(acc.p10);
      rows.push({
        model: guardUndated(rawModel),
        score: avg(acc.p1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`WebApp1K returned too few models: ${rows.length}`);
    return rows;
  },
};

export default board;
