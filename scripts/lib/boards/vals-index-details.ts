// The inline Vals Index chart omits several fields that its linked JSON file includes.
// Join that file by the complete model slug, then verify the version, task labels and scores.
import { fetchJson } from '../util.ts';
import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';

type Fields = Record<string, unknown>;
type View = {
  metadata: { version: string; benchmark_id: string; tasks: Record<string, string> };
  tasks: Record<string, Record<string, Fields>>;
};
const labels: Record<string, BoardStat> = {
  accuracy: { name: 'Accuracy before rounding', unit: '%', better: 'higher' },
  cost_per_test: { name: 'Cost per test', unit: 'usd', better: 'lower' },
  latency: { name: 'Latency per test', unit: 'seconds', better: 'lower' },
  avg_input_tokens: { name: 'Input tokens per test', unit: 'tokens' },
  avg_output_tokens: { name: 'Output tokens per test', unit: 'tokens' },
  avg_reasoning_tokens: { name: 'Reasoning tokens per test', unit: 'tokens' },
  avg_cache_read_tokens: { name: 'Cache read tokens per test', unit: 'tokens' },
  avg_cache_write_tokens: { name: 'Cache write tokens per test', unit: 'tokens' },
  token_tasks_measured: { name: 'Tests with token counts', unit: 'count' },
  input_tokens: { name: 'Total input tokens', unit: 'tokens' },
  output_tokens: { name: 'Total output tokens', unit: 'tokens' },
  reasoning_tokens: { name: 'Total reasoning tokens', unit: 'tokens' },
  cache_read_tokens: { name: 'Total cache read tokens', unit: 'tokens' },
  cache_write_tokens: { name: 'Total cache write tokens', unit: 'tokens' },
  tasks_measured: { name: 'Tests with turn counts', unit: 'count' },
  avg_turns: { name: 'Mean turns per test', unit: 'count' },
  avg_query_seconds: { name: 'Mean query latency', unit: 'seconds', better: 'lower' },
  median_query_seconds: { name: 'Median query latency', unit: 'seconds', better: 'lower' },
  avg_ttft_seconds: { name: 'Mean time to first token', unit: 'seconds', better: 'lower' },
  reasoning_pct: { name: 'Output time on reasoning', unit: '%' },
  tool_call_pct: { name: 'Output time on tool calls', unit: '%' },
  content_pct: { name: 'Output time on content', unit: '%' },
  temperature: { name: 'Sampling temperature' },
  top_p: { name: 'Top-p sampling threshold' },
  max_output_tokens: { name: 'Output token limit', unit: 'tokens' },
};
function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Vals Index: unexpected ' + what);
}
function values(x: unknown): Fields {
  if (x == null) return {};
  check(typeof x === 'object' && !Array.isArray(x), 'run details');
  return x as Fields;
}

export async function indexDetails(
  html: string,
  board: Leaderboard,
  slug: string,
  version: string,
  rows: LeaderboardRow[],
) {
  const links = new Set(
    [...html.matchAll(/\/_astro\/benchmark_view_[\w.-]+\.json/g)]
      .map((m) => m[0])
      .filter((path) => path.startsWith('/_astro/benchmark_view_' + slug + '.')),
  );
  check(links.size === 1, 'chart link for ' + slug);
  const { metadata, tasks } = await fetchJson<View>('https://www.vals.ai' + [...links][0]);
  check(metadata.version === version && metadata.benchmark_id === slug, 'chart edition');
  const parts = board.parts ?? {};
  const partLabel = (task: string) => {
    const label = parts[task];
    return typeof label === 'string' ? label : label.name;
  };
  const stats: Record<string, BoardStat> = { latency: labels.latency };
  const exact = new Set<string>();
  const seen = new Set<string>();
  const taskNames = ['overall', ...Object.keys(parts)];
  check(Object.keys(tasks).length === taskNames.length, 'component count');
  for (const task of taskNames) {
    check(metadata.tasks[task] === (task === 'overall' ? 'Overall' : partLabel(task)), task + ' label');
    check(Object.keys(tasks[task]).length === rows.length, task + ' count');
  }
  for (const row of rows) {
    const model = row.link?.match(/^https:\/\/www\.vals\.ai\/models\/([^/?#]+)$/)?.[1].replace('_', '/');
    check(model && !seen.has(model), 'model slug');
    seen.add(model);
    const m = (row.metrics ??= {});
    for (const task of taskNames) {
      const run = tasks[task][model];
      const overall = task === 'overall';
      check(run && typeof run.accuracy === 'number' && run.accuracy >= 0 && run.accuracy <= 100, task + ' score');
      check(overall ? Math.abs(row.score - run.accuracy) < 0.006 : m[task] === run.accuracy, task + ' score mismatch');
      const turn = values(run.turn_metrics);
      const fields = { ...run, ...values(run.token_totals), ...turn, ...values(turn.output_time_split) };
      const prefix = overall ? '' : task + ':';
      for (const [key, value] of Object.entries(fields)) {
        if (typeof value !== 'number' || (!overall && key === 'accuracy')) continue;
        check(Number.isFinite(value) && value >= 0, task + ' ' + key);
        const metric = prefix + key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
        check(key === 'stderr' || Object.hasOwn(labels, key), 'numeric field ' + key);
        if (key !== 'stderr') {
          stats[metric] = overall ? labels[key] : { ...labels[key], name: partLabel(task) + ' · ' + labels[key].name };
        }
        m[metric] = value;
        exact.add(metric);
      }
    }
  }
  board.stats = stats;
  board.exactMetrics = [...exact];
}
