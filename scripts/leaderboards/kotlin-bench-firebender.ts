import { createHash } from 'node:crypto';
import { pausedURL } from '../../src/lib/source-pauses.ts';
import { bodyHooks } from '../lib/util.ts';
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';

const asset = 'https://firebender.com/_next/static/chunks/1865-8c900bf4d4592b21.js';
const feed = 'https://web.archive.org/web/20260719040113id_/' + asset;
const url = 'https://web.archive.org/web/20260719040100/https://firebender.com/blog/kotlin-bench-v2#results';

// The V2 Results table reads h6 from module 54965. Both charts hide two more
// rows (GLM-4.7 and GLM-4.7-FP8) that the table includes.
const excluded = new Set(['gpt-5.3-codex-api-preview', 'claude-3.5-sonnet', 'claude-3.7-sonnet', 'codex-5.3', 'gemini-2.5-pro']);
const aliases: Record<string, string> = {
  'gpt-5.3-codex': 'gpt-5-3-codex',
  'claude-opus-4-5': 'claude-opus-4-5',
  'gpt-5.2': 'gpt-5-2',
  'gemini-3-pro-preview': 'gemini-3-pro',
  'gpt-5.2-codex-high': 'gpt-5-2-codex',
  'gemini-3-flash-preview': 'gemini-3-flash',
  'gpt-5.1-codex': 'gpt-5-1-codex',
  'claude-sonnet-4-5-20250929': 'claude-sonnet-4-5',
  'gpt-5.2-codex': 'gpt-5-2-codex',
  'gemini-3.1-pro-preview': 'gemini-3-1-pro',
  'kimi-k2.5': 'kimi-k2-5',
  'glm-5': 'glm-5',
  'claude-sonnet-4-20250514': 'claude-sonnet-4',
  'zai-glm-4.7': 'glm-4-7',
  'zai-glm-4.7-fp8': 'glm-4-7',
  'gpt-4.1': 'gpt-4-1',
};
const repositories: [string, string, number][] = [
  ['datetime', 'Kotlin/kotlinx-datetime', 6],
  ['coroutines', 'Kotlin/kotlinx.coroutines', 12],
  ['anki', 'ankidroid/Anki-Android', 22],
  ['ktlint', 'pinterest/ktlint', 36],
  ['thunderbird', 'thunderbird/thunderbird-android', 6],
  ['wordpress', 'wordpress-mobile/WordPress-Android', 18],
];
const parts = Object.fromEntries(repositories.map(([key, name, n]) =>
  [key, { name, group: 'Repository', note: 'Pass rate on ' + n + ' tasks.' }]));

type Cell = { passed: number; total: number; pass_rate: number };
type Numbers = Record<string, number>;
type Cost = Record<'total_input_tokens' | 'total_cached_input_tokens' | 'total_uncached_input_tokens' |
  'total_output_tokens' | 'cache_hit_rate' | 'total_cost_usd' | 'avg_cost_per_task_usd' | 'cost_per_success_usd', number>;
type Timing = Record<'avg_ms' | 'median_ms' | 'min_ms' | 'max_ms' | 'avg_passed_ms' | 'avg_failed_ms', number>;
type Group<T = Numbers> = { by_model: Record<string, T> };
type Report = {
  metadata: { generated_at: string; version: string; total_results: number };
  summary: { total_tasks: number; total_models: number; total_runs: number; total_passed: number };
  core_metrics: {
    model_rankings: (Cell & { model: string; rank: number })[];
    model_repo_matrix: Record<string, Record<string, Cell>>;
    repo_pass_rates: Record<string, Cell & { num_instances: number }>;
  };
  timing_analysis: Group<Timing>;
  cost_analysis: Group<Cost & { pricing: Numbers }>;
  conversation_metrics: Group;
  code_change_metrics: Group;
  linter_analysis: Group;
  tool_usage: Group<{ tools: Numbers; total_tool_calls: number; avg_per_task: number }> & {
    pass_fail_comparison: Record<string, Numbers>;
    intellij_tools: Record<string, { total: number; tools: Numbers }>;
  };
};
function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Kotlin-bench V2 aggregate changed');
}

// Read the four non-task ranges of the captured JSON literal and the table's
// selection rule. Discard the intervening records without decoding them.
async function report(): Promise<Report> {
  if (pausedURL(feed) || pausedURL(asset)) throw new Error('Automated reads paused pending permission');
  const response = await fetch(feed, {
    redirect: 'error', signal: AbortSignal.timeout(60_000),
    headers: { 'user-agent': 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)' },
  });
  if (response.status !== 200 || !response.body) throw new Error(response.status + ' ' + feed);
  const ranges = [[0, 13578], [36516, 41800], [60116, 69697], [370107, 394235]];
  const slices = ranges.map(([start, end]) => Buffer.alloc(end - start));
  const reader = response.body.getReader();
  let pos = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const next = pos + value.length;
      check(next <= 395588);
      for (const [i, [start, end]] of ranges.entries()) {
        const from = Math.max(pos, start), to = Math.min(next, end);
        if (from < to) slices[i].set(value.subarray(from - pos, to - pos), from - start);
      }
      pos = next;
    }
  } finally {
    await reader.cancel();
  }
  const sha = createHash('sha256').update(Buffer.concat(slices)).digest('hex');
  check(pos === 395588 && sha === '0de4bb821a097aa8b481b44aac702d6cd67bc5ed61949600c43aaf282836971f');
  const [a, b, c, d] = slices;
  const json = a.subarray(413, -1).toString() + '},' + b.toString() + c.subarray(0, -1).toString() + '},' + d.subarray(0, 21655).toString();
  const parsed: Report = JSON.parse(json);
  for (const hook of bodyHooks) hook(feed, json);
  return parsed;
}

const timing = 'Firebender includes only positive recorded durations.';
const lint = 'Firebender labels only some lint calls as empty or productive.';
const price = 'Historical rate used in the table’s cost estimate.';
const count = (name: string, note?: string): BoardStat => ({ name, unit: 'count', ...(note ? { note } : {}) });
const time = (name: string): BoardStat => ({ name, unit: 'ms', better: 'lower', note: timing });
const rate = (name: string): BoardStat => ({ name, unit: 'usd-per-mtok', note: price });
const stats: Record<string, BoardStat> = {
  passed: { ...count('Tasks passed'), better: 'higher' },
  cost: { name: 'Estimated cost per task', unit: 'usd', better: 'lower' },
  runCost: { name: 'Estimated cost for all 100 tasks', unit: 'usd', better: 'lower' },
  successCost: { name: 'Estimated cost per success', unit: 'usd', better: 'lower', note: 'Total cost divided by tasks passed.' },
  priceIn: rate('Uncached input rate'), priceCached: rate('Cached input rate'), priceOut: rate('Output rate'),
  cacheHits: { name: 'Cached share of input tokens', unit: '%' },
  inputTokens: { name: 'Total input tokens', unit: 'tokens' },
  cachedInputTokens: { name: 'Cached input tokens', unit: 'tokens' },
  uncachedInputTokens: { name: 'Uncached input tokens', unit: 'tokens' },
  outputTokens: { name: 'Total output tokens', unit: 'tokens' },
  meanInput: { name: 'Mean input tokens per task', unit: 'tokens' },
  meanOutput: { name: 'Mean output tokens per task before rounding', unit: 'tokens' },
  meanTime: time('Mean agent time'), medianTime: time('Median agent time'),
  minTime: time('Shortest agent time'), maxTime: time('Longest agent time'),
  passedTime: time('Mean agent time on passes'), failedTime: time('Mean agent time on failures'),
  messages: count('Mean messages per task'), turns: count('Mean assistant turns per task'),
  passedMessages: count('Mean messages on passes'), failedMessages: count('Mean messages on failures'),
  tools: count('Total tool calls'), meanTools: count('Mean tool calls per task'),
  passedTools: count('Mean tool calls on passes'), failedTools: count('Mean tool calls on failures'),
  reads: count('File reads'), writes: count('File writes'), edits: count('File edits'),
  deletes: count('File deletions'), terminalCalls: count('Terminal commands'),
  greps: count('Grep calls'), globs: count('Glob calls'), directoryLists: count('Directory listings'),
  ide: count('IntelliJ tool calls'), definitions: count('Go-to-definition calls'), usages: count('Find-usages calls'),
  renames: count('Symbol renames'), deletions: count('Symbol deletions'), lintCalls: count('Lint calls'),
  emptyLint: count('Empty lint calls', lint), productiveLint: count('Productive lint calls', lint),
  emptyRate: { name: 'Empty share of lint calls', unit: '%', note: lint },
  productiveRate: { name: 'Productive share of lint calls', unit: '%', note: lint },
  passedLint: count('Mean lint calls on passes'), failedLint: count('Mean lint calls on failures'),
  linesAdded: count('Mean lines added per task'), linesRemoved: count('Mean lines removed per task'),
  linesChanged: count('Mean lines changed per task'), filesChanged: count('Mean files changed per task'),
  passedLines: count('Mean lines changed on passes'), failedLines: count('Mean lines changed on failures'),
};

function passes(cell: Cell, n: number) {
  check(Number.isInteger(cell.passed) && cell.passed >= 0 && cell.passed <= n);
  check(cell.total === n && cell.pass_rate === cell.passed / n);
  return cell.passed;
}

function rows(data: Report): LeaderboardRow[] {
  const { summary, metadata, core_metrics: core } = data;
  check(metadata.generated_at === '2026-02-24T21:48:30.182464' && metadata.version === '1.0' && metadata.total_results === 2100);
  check(summary.total_tasks === 100 && summary.total_models === 21 && summary.total_runs === 2100 && summary.total_passed === 569);
  const expected = new Set([...Object.keys(aliases), ...excluded]);
  const totals: Numbers = {};
  const out: LeaderboardRow[] = [];
  for (const [i, entry] of core.model_rankings.entries()) {
    const { model } = entry;
    check(expected.delete(model) && entry.rank === i + 1);
    const passed = passes(entry, 100);
    const matrix = core.model_repo_matrix[model], metrics: Numbers = { passed };
    check(Object.keys(matrix).length === 6);
    let sum = 0;
    for (const [key, name, n] of repositories) {
      const cell = matrix[name];
      sum += passes(cell, n);
      totals[key] = (totals[key] ?? 0) + cell.passed;
      metrics[key] = cell.pass_rate * 100;
    }
    check(sum === passed);
    if (excluded.has(model)) continue;

    const c = data.cost_analysis.by_model[model], t = data.timing_analysis.by_model[model];
    const v = data.conversation_metrics.by_model[model], changes = data.code_change_metrics.by_model[model];
    const u = data.tool_usage.by_model[model], byOutcome = data.tool_usage.pass_fail_comparison[model];
    const ide = data.tool_usage.intellij_tools[model], l = data.linter_analysis.by_model[model];
    const p = c.pricing;
    const estimate = (c.total_uncached_input_tokens * p.input_per_1m + c.total_cached_input_tokens * p.cached_input_per_1m +
      c.total_output_tokens * p.output_per_1m) / 1e6;
    const agrees = (a: number, b: number) => Math.abs(a - b) <= 0.000050001;
    check(c.total_input_tokens === c.total_cached_input_tokens + c.total_uncached_input_tokens);
    check(c.total_input_tokens === v.total_input_tokens && c.total_output_tokens === v.total_output_tokens);
    check(agrees(estimate, c.total_cost_usd) && agrees(estimate / 100, c.avg_cost_per_task_usd) &&
      agrees(estimate / passed, c.cost_per_success_usd));
    check(Math.abs(c.total_cached_input_tokens / c.total_input_tokens - c.cache_hit_rate) <= 0.00050001);
    check(ide.tools.read_lints === l.total_calls && t.min_ms > 0 && t.min_ms <= t.avg_ms && t.avg_ms <= t.max_ms);
    Object.assign(metrics, {
      runCost: c.total_cost_usd, successCost: c.cost_per_success_usd,
      priceIn: p.input_per_1m, priceCached: p.cached_input_per_1m, priceOut: p.output_per_1m,
      cacheHits: c.cache_hit_rate * 100, inputTokens: c.total_input_tokens, cachedInputTokens: c.total_cached_input_tokens,
      uncachedInputTokens: c.total_uncached_input_tokens, outputTokens: c.total_output_tokens,
      meanInput: v.avg_input_tokens, meanOutput: v.avg_output_tokens,
      meanTime: t.avg_ms, medianTime: t.median_ms, minTime: t.min_ms, maxTime: t.max_ms,
      passedTime: t.avg_passed_ms, failedTime: t.avg_failed_ms,
      messages: v.avg_messages, turns: v.avg_assistant_turns,
      passedMessages: v.avg_messages_passed, failedMessages: v.avg_messages_failed,
      tools: u.total_tool_calls, meanTools: u.avg_per_task,
      passedTools: byOutcome.avg_tools_passed, failedTools: byOutcome.avg_tools_failed,
      ide: ide.total, definitions: ide.tools.go_to_definition, usages: ide.tools.find_usages,
      renames: ide.tools.rename_symbol, deletions: ide.tools.delete_symbol, lintCalls: l.total_calls,
      emptyLint: l.empty_calls, productiveLint: l.productive_calls,
      emptyRate: l.empty_rate * 100, productiveRate: l.productive_rate * 100,
      passedLint: l.avg_calls_passed, failedLint: l.avg_calls_failed,
      linesAdded: changes.avg_lines_added, linesRemoved: changes.avg_lines_removed,
      linesChanged: changes.avg_lines_changed, filesChanged: changes.avg_files_changed,
      passedLines: changes.avg_lines_passed, failedLines: changes.avg_lines_failed,
    });
    // The raw tool map also has malformed names. Retain only the documented
    // IDE tools above and explicit counts of common file and terminal tools.
    for (const [name, key] of Object.entries({
      read: 'reads', write: 'writes', edit: 'edits', delete_file: 'deletes', run_terminal_cmd: 'terminalCalls',
      grep: 'greps', glob: 'globs', list_dir: 'directoryLists',
    })) {
      if (Object.hasOwn(u.tools, name)) metrics[key] = u.tools[name];
    }
    check(Object.values(metrics).every(n => Number.isFinite(n) && n >= 0));
    const setting = model === 'gpt-5.2-codex-high' ? 'V2, high' : model === 'zai-glm-4.7-fp8' ? 'V2, FP8' : 'V2';
    out.push({
      model, setting, score: entry.pass_rate * 100, harness: 'Firebender', agentOrg: 'Firebender', submitter: 'Firebender',
      cost: c.avg_cost_per_task_usd, preserveCostPrecision: true, tokens: v.avg_output_tokens, metrics,
    });
  }
  check(!expected.size && out.length === 16 && Object.values(totals).reduce((a, b) => a + b) === summary.total_passed);
  for (const [key, name, n] of repositories) {
    const repo = core.repo_pass_rates[name];
    check(repo.num_instances === n && passes(repo, n * summary.total_models) === totals[key]);
  }
  return out;
}

export default {
  benchmark: 'kotlin-bench-firebender',
  url, feed, static: 'paper', archived: { date: '2026-07-19', url: feed },
  terms: 'Firebender published the aggregate results in its public V2 article. The Internet Archive preserved the table before the service closed.',
  headline: 'The February 24, 2026 table reports the percentage of 100 tasks that passed repository tests in Firebender for Android Studio.',
  aliases, reference: ['Firebender'], parts, stats, exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
  async fetch() { return rows(await report()); },
} satisfies Leaderboard;
