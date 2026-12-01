// IOI 2025 on Vals AI. Reads the ioi2025 task slice from Vals AI's published benchmark_view_ioi JSON
// (discovered dynamically from the IOI benchmark page). Vals reports percentage of the 600-point IOI
// total; multiply by 6 to match IOI 2025's official 0-600 point scale.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { VALS_ALIASES, VALS_TERMS, valsPage } from './vals-index.ts';

interface IoiRun {
  accuracy?: number | null;
  latency?: number | null;
  stderr?: number | null;
  cost_per_test?: number | null;
  token_totals?: {
    input_tokens?: number | null;
    output_tokens?: number | null;
    reasoning_tokens?: number | null;
    cache_read_tokens?: number | null;
    cache_write_tokens?: number | null;
  } | null;
  token_tasks_measured?: number | null;
  compute_effort?: string | null;
  reasoning_effort?: string | null;
  harness?: string | null;
}

const URL = `${valsPage('ioi')}?task=ioi2025`;

const board: Leaderboard = {
  benchmark: 'ioi-2025',
  host: 'Vals AI',
  url: URL,
  feed: `${valsPage('ioi')} (benchmark_view_ioi JSON, ioi2025 task)`,
  terms: VALS_TERMS,
  headline: 'IOI 2025 total score out of 600 points (6 tasks), scaled from Vals AI percentage of maximum score.',
  aliases: VALS_ALIASES,
  stats: {
    latency: { name: 'Latency per task', unit: 'seconds', better: 'lower' },
    inputTokens: { name: 'Total input tokens', unit: 'tokens', better: 'lower' },
    outputTokens: { name: 'Total output tokens', unit: 'tokens', better: 'lower' },
    reasoningTokens: { name: 'Total reasoning tokens', unit: 'tokens', better: 'lower' },
    cacheReadTokens: { name: 'Total cache read tokens', unit: 'tokens' },
    cacheWriteTokens: { name: 'Total cache write tokens', unit: 'tokens' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(valsPage('ioi'));
    const file = html.match(/\/_astro\/benchmark_view_[\w.-]+\.json/)?.[0];
    if (!file) throw new Error('Vals AI IOI page missing benchmark_view JSON link');
    const view = await fetchJson<{ tasks?: Record<string, Record<string, IoiRun>> }>(`https://www.vals.ai${file}`);
    const runs = view?.tasks?.ioi2025;
    if (!runs) throw new Error('Vals AI IOI benchmark_view JSON missing ioi2025 task');

    const rows: LeaderboardRow[] = [];
    for (const [rawKey, r] of Object.entries(runs)) {
      if (typeof r.accuracy !== 'number' || !Number.isFinite(r.accuracy)) continue;
      const model = rawKey.includes('/') ? rawKey.split('/').slice(1).join('/') : rawKey;
      const score = r.accuracy * 6;
      const effort = r.compute_effort || r.reasoning_effort || undefined;
      const setting = effort ? `${effort} effort` : undefined;
      const metrics: Record<string, number> = {};
      if (typeof r.latency === 'number' && Number.isFinite(r.latency) && r.latency > 0) metrics.latency = r.latency;
      const tt = r.token_totals;
      if (tt) {
        if (typeof tt.input_tokens === 'number' && tt.input_tokens > 0) metrics.inputTokens = tt.input_tokens;
        if (typeof tt.output_tokens === 'number' && tt.output_tokens > 0) metrics.outputTokens = tt.output_tokens;
        if (typeof tt.reasoning_tokens === 'number' && tt.reasoning_tokens > 0) metrics.reasoningTokens = tt.reasoning_tokens;
        if (typeof tt.cache_read_tokens === 'number' && tt.cache_read_tokens > 0) metrics.cacheReadTokens = tt.cache_read_tokens;
        if (typeof tt.cache_write_tokens === 'number' && tt.cache_write_tokens > 0) metrics.cacheWriteTokens = tt.cache_write_tokens;
      }
      const tokens = typeof tt?.output_tokens === 'number' && typeof r.token_tasks_measured === 'number' && r.token_tasks_measured > 0
        ? tt.output_tokens / r.token_tasks_measured
        : undefined;
      const cost = typeof r.cost_per_test === 'number' && Number.isFinite(r.cost_per_test) && r.cost_per_test >= 0
        ? r.cost_per_test
        : undefined;
      const hasCi = typeof r.stderr === 'number' && Number.isFinite(r.stderr) && r.stderr > 0;
      const ciLow = hasCi ? Math.max(0, (r.accuracy - 1.96 * r.stderr!) * 6) : undefined;
      const ciHigh = hasCi ? Math.min(600, (r.accuracy + 1.96 * r.stderr!) * 6) : undefined;
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(r.harness ? { harness: r.harness } : {}),
        ...(cost !== undefined ? { cost } : {}),
        ...(tokens !== undefined ? { tokens } : {}),
        ...(ciLow !== undefined && ciHigh !== undefined ? { low: ciLow, high: ciHigh } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`Expected at least 20 IOI 2025 rows on Vals AI, got ${rows.length}`);
    return rows;
  },
};
export default board;
