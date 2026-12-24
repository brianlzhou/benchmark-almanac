import test from 'node:test';
import assert from 'node:assert/strict';
import board, { atlasMechanicalRows } from '../../leaderboards/atlas-mechanical-engineering.ts';
import { scoreValues } from '../score-precision.ts';

const post = {
  title: 'ATLAS-Mechanical Engineering', slug: { current: board.benchmark },
  currentVersionKey: 'a', selectedVersionKey: 'a',
  benchmarkResultsContent: ['Rubric score is the sum of weights', 'evaluated in OpenCode',
    'Codex for OpenAI models and Claude Code for Anthropic models', 'Antigravity is not used for Google models'],
};
const version = 'v1.0.0';
const provider: Record<string, string> = { GPT: 'OpenAI', Claude: 'Anthropic', Gemini: 'Google', Kimi: 'Moonshot AI',
  DeepSeek: 'DeepSeek', Muse: 'Meta', Inkling: 'Thinking Machines', Grok: 'xAI', Nemotron: 'NVIDIA' };
function input() {
  const rows = Object.keys(board.aliases!).map(model => {
    const sourceProvider = provider[model.split(/[- ]/)[0]];
    const reasoningEffort = model === 'Gemini 4 Carbon' ? 'High' : sourceProvider === 'Google' ? 'Xhigh' : 'Max';
    const metrics: Record<string, number> = { rubric_score_percent: 50.1, cost_usd_per_task: 13.765,
      avg_rollout_time_minutes: 13.5, input_tokens_per_task: 12345678, output_tokens_per_task: 123456 };
    const raw: Record<string, string> = { model, provider: sourceProvider, reasoning_effort: reasoningEffort,
      ...Object.fromEntries(Object.entries(metrics).map(([k, v]) => [k, String(v)])), leaderboard_featured: 'false',
      pareto_featured: 'false', table_featured: 'false', benchmark_version: version };
    return { model, sourceProvider, provider: sourceProvider, reasoningEffort, metrics, raw };
  });
  return { rows, version, columns: Object.keys(rows[0].raw) };
}
function html(results = input(), metadata = post) {
  const data = { query: { articleSlug: board.benchmark }, props: { pageProps: { post: metadata, uploadedResults: { results } } } };
  return '<script id="__NEXT_DATA__" type="application/json">' + JSON.stringify(data) + '</script>';
}

test('ATLAS reads the entire board, including nonfeatured rows and the source digits', () => {
  const result = atlasMechanicalRows(html());
  assert.equal(result.length, 18);
  assert.equal(board.harnesses, 'system');
  assert.equal(board.aliasesOnly, true);
  assert.equal(board.aliases!['DeepSeek V4.1 Flash 1214'], 'deepseek-v4-1-flash-1214');
  assert.equal(result.find(r => r.model === 'Gemini 4 Carbon')?.setting, 'high');
  assert.equal(result.find(r => r.model === 'Gemini 4 Hydrogen')?.harness, 'OpenCode');
  assert.equal(result.find(r => r.model === 'Claude Sonnet 5.6')?.harness, 'Claude Code');
  const r = result.find(r => r.model === 'GPT-6.2 Astra')!;
  assert.equal(r.harness, 'Codex');
  assert.equal(r.trials, 3);
  assert.equal(r.tokens, 123456);
  assert.deepEqual(scoreValues(r, false), { score: 50.1, cost: 13.765, metrics: { minutes: 13.5, inputTokens: 12345678 } });
});

test('ATLAS rejects a changed edition, metric, participant, harness, effort or unit', () => {
  assert.throws(() => atlasMechanicalRows(html() + html()), /page data/);
  assert.throws(() => atlasMechanicalRows(html(input(), { ...post, selectedVersionKey: 'b' })), /edition/);
  assert.throws(() => atlasMechanicalRows(html(input(), { ...post, benchmarkResultsContent: [] })), /metric or harness/);
  const bad: ((d: ReturnType<typeof input>) => void)[] = [
    d => d.rows.pop(), d => d.rows[1] = d.rows[0], d => d.columns.pop(), d => d.version = 'v2.0.0',
    d => d.rows[0].raw.provider = 'Other', d => d.rows[0].reasoningEffort = 'Other', d => d.rows[0].model += ' (old)',
    d => d.rows[0].metrics.cost_usd_per_task = 15, d => d.rows[0].raw.cost_usd_per_task = '',
    d => { d.rows[0].metrics.rubric_score_percent = 101; d.rows[0].raw.rubric_score_percent = '101'; },
    d => { d.rows[0].metrics.output_tokens_per_task = 1.5; d.rows[0].raw.output_tokens_per_task = '1.5'; },
  ];
  for (const change of bad) {
    const data = input();
    change(data);
    assert.throws(() => atlasMechanicalRows(html(data)), /Review ATLAS/);
  }
});
