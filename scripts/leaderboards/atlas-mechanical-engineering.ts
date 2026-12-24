// Handshake's filters initially hide three results. The uploaded table includes
// every configuration, with full-precision prices and tokens per task.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { preservePublishedResults } from '../lib/boards/preserve-published-results.ts';
import { fetchText } from '../lib/util.ts';

const id = 'atlas-mechanical-engineering';
const url = 'https://joinhandshake.com/research/benchmarks/' + id + '/';
const version = 'v1.0.0';
// The original report identifies 16 harnesses. The updated leaderboard also
// names Claude Code as the harness for the two later Anthropic models.
const systems: Record<string, [string, string, string, string]> = {
  'GPT-6.3 Astra': ['gpt-6-3-astra', 'OpenAI', 'Codex', 'Max'],
  'GPT-6.2 Astra': ['gpt-6-2-astra', 'OpenAI', 'Codex', 'Max'],
  'GPT-6.2 Sol': ['gpt-6-2-sol', 'OpenAI', 'Codex', 'Max'],
  'Claude Fable 5.2': ['claude-fable-5-2', 'Anthropic', 'Claude Code', 'Max'],
  'Claude Sonnet 5.5': ['claude-sonnet-5-5', 'Anthropic', 'Claude Code', 'Max'],
  'Claude Opus 5.5': ['claude-opus-5-5', 'Anthropic', 'Claude Code', 'Max'],
  'Claude Sonnet 5.6': ['claude-sonnet-5-6', 'Anthropic', 'Claude Code', 'Max'],
  'Claude Opus 5.6': ['claude-opus-5-6', 'Anthropic', 'Claude Code', 'Max'],
  'Gemini Helium': ['gemini-helium', 'Google', 'OpenCode', 'Xhigh'],
  'Gemini 4 Neon': ['gemini-4-neon', 'Google', 'OpenCode', 'Xhigh'],
  'Gemini 4 Hydrogen': ['gemini-4-hydrogen', 'Google', 'OpenCode', 'Xhigh'],
  'Gemini 4 Carbon': ['gemini-4-carbon', 'Google', 'OpenCode', 'High'],
  'Kimi K3.1 Pro': ['kimi-k3-1-pro', 'Moonshot AI', 'OpenCode', 'Max'],
  'DeepSeek V4.1 Flash 1214': ['deepseek-v4-1-flash-1214', 'DeepSeek', 'OpenCode', 'Max'],
  'Muse Wonder 1.0': ['muse-wonder', 'Meta', 'OpenCode', 'Max'],
  'Inkling 2 Small': ['inkling-2-small', 'Thinking Machines', 'OpenCode', 'Max'],
  'Grok 4.7': ['grok-4-7', 'xAI', 'OpenCode', 'Max'],
  'Nemotron 3.5 Super VL': ['nemotron-3-5-super-vl', 'NVIDIA', 'OpenCode', 'Max'],
};
const aliases = Object.fromEntries(Object.entries(systems).map(([name, [model]]) => [name, model]));
const metrics = ['rubric_score_percent', 'cost_usd_per_task', 'avg_rollout_time_minutes', 'input_tokens_per_task', 'output_tokens_per_task'];
const columns = ['model', 'provider', 'reasoning_effort', ...metrics, 'leaderboard_featured', 'pareto_featured', 'table_featured', 'benchmark_version'];
type Result = {
  model: string; sourceProvider: string; provider: string; reasoningEffort: string;
  metrics: Record<string, number>; raw: Record<string, string>;
};
function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review ATLAS-Mechanical Engineering ' + field);
}

export function atlasMechanicalRows(html: string): LeaderboardRow[] {
  const scripts = [...html.matchAll(/<script\b[^>]*\bid="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/g)];
  check(scripts.length === 1, 'page data');
  const page = JSON.parse(scripts[0][1]);
  const props = page?.props?.pageProps;
  const post = props?.post;
  const data = props?.uploadedResults?.results;
  check(page?.query?.articleSlug === id && post?.slug?.current === id && post?.title === 'ATLAS-Mechanical Engineering' &&
    post.currentVersionKey && post.selectedVersionKey === post.currentVersionKey && data?.version === version, 'edition');
  const method = JSON.stringify(post.benchmarkResultsContent ?? []);
  check(method.includes('Rubric score is the sum of weights') && method.includes('evaluated in OpenCode') &&
    method.includes('Codex for OpenAI models and Claude Code for Anthropic models') &&
    method.includes('Antigravity is not used for Google models'), 'metric or harness');
  check(Array.isArray(data.columns) && JSON.stringify([...data.columns].sort()) === JSON.stringify([...columns].sort()) &&
    Array.isArray(data.rows) && data.rows.length === Object.keys(systems).length, 'columns or cohort');
  const seen = new Set<string>();
  return data.rows.map((r: Result) => {
    const name = r?.model;
    check(typeof name === 'string' && Object.hasOwn(systems, name) && !seen.has(name), 'participant ' + name);
    seen.add(name);
    const [, provider, harness, effort] = systems[name];
    const raw = r.raw;
    check(raw?.benchmark_version === version && raw.model === name && raw.provider === provider &&
      r.provider === provider && r.sourceProvider === provider && raw.reasoning_effort === effort && r.reasoningEffort === effort, name);
    check(r.metrics && Object.keys(r.metrics).length === metrics.length && metrics.every(k =>
      typeof raw[k] === 'string' && /^\d+(?:\.\d+)?$/.test(raw[k]) &&
      Number.isFinite(r.metrics[k]) && r.metrics[k] === Number(raw[k])), name + ' metrics');
    const [score, cost, minutes, inputTokens, tokens] = metrics.map(k => r.metrics[k]);
    check(score <= 100 && cost > 0 && minutes > 0 && [inputTokens, tokens].every(x => Number.isSafeInteger(x) && x > 0), name + ' units');
    return { model: name, harness, setting: effort.toLowerCase(), score, cost, tokens, trials: 3,
      metrics: { minutes, inputTokens }, preserveSourceNumbers: true, preserveCostPrecision: true };
  });
}

const board: Leaderboard = {
  benchmark: id, url, feed: url + ' (__NEXT_DATA__ uploadedResults.results, v1.0.0)',
  terms: 'Handshake AI Research publishes these aggregate scores and offers a CSV download. Its website terms apply.',
  aliases, aliasesOnly: true, harnesses: 'system',
  stats: {
    minutes: { name: 'Average rollout time', unit: 'minutes', better: 'lower' },
    inputTokens: { name: 'Input tokens per task', unit: 'tokens', better: 'lower' },
  },
  chart: {
    title: 'Rubric score and cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Rubric score', unit: '%', better: 'higher' },
  },
  async fetch() {
    const rows = atlasMechanicalRows(await fetchText(url));
    preservePublishedResults(id, rows, name => aliases[name]);
    return rows;
  },
};
export default board;
