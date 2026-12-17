import assert from 'node:assert/strict';
import { test } from 'node:test';
import board, { entries, parseNovember2024 } from '../../leaderboards/livebench-1-0-2024-11-25.ts';
import { makeResolver } from '../models.ts';
import { scoreValues } from '../score-precision.ts';

const groups = {
  Reasoning: ['web_of_lies_v2', 'zebra_puzzle', 'spatial'],
  Coding: ['LCB_generation', 'coding_completion'],
  Mathematics: ['AMPS_Hard', 'math_comp', 'olympiad'],
  'Data Analysis': ['cta', 'tablejoin', 'tablereformat'],
  Language: ['connections', 'plot_unscrambling', 'typos'],
  IF: ['paraphrase', 'simplify', 'story_generation', 'summarize'],
};
const tasks = Object.values(groups).flat().sort();
const phi = 'phi-3-small-8k-instruct';
const categories = JSON.stringify(groups);

function fixture() {
  const columns = ['model', ...tasks];
  const rows = Object.keys(entries).map(model => {
    if (model === 'deepseek-v3') {
      // Published row. Rounding the six means to two decimals before averaging gives 60.46.
      return [model, '67', '61.538', '62', '32.833', '58', '60.417', '54.203', '75.517',
        '47.621', '76.2', '50', '76.417', '72.85', '32.82', '92', '62', '86', '34.25'];
    }
    const values: Record<string, string> = model === phi
      ? { connections: '', plot_unscrambling: '15.888', typos: '10' }
      : { LCB_generation: '100', coding_completion: '100' };
    return [model, ...tasks.map(k => values[k] ?? '0')];
  });
  const run = (cats = categories) => parseNovember2024([columns, ...rows].map(r => r.join(',')).join('\r\n'), cats);
  return { columns, rows, run };
}

test('November 2024 uses six equally weighted means and rounds only the global score', () => {
  assert.equal(board.benchmark, 'livebench-1-0-2024-11-25');
  assert.equal(board.url, 'https://livebench.ai/#/release/2024-11-25');
  assert.equal(board.feed, 'https://livebench.ai/v1/table_2024_11_25.csv');
  const rows = fixture().run();
  assert.equal(rows.length, 65);
  assert.equal(Object.keys(board.parts!).length, 24);
  assert.deepEqual(board.exactMetrics, Object.keys(board.parts!));
  const original = rows.find(r => r.model === 'deepseek-v3')!;
  assert.equal(original.score, 60.45);
  assert.equal(original.metrics!.Language, (32.833 + 47.621 + 62) / 3);
  assert.equal(scoreValues(original, false, board.exactMetrics).metrics.Language, 47.4846666666667);
  const synthetic = rows.find(r => r.model === 'azerogpt')!;
  assert.equal(synthetic.score, 16.67);
  assert.equal(synthetic.metrics!['suite:connections'], 0);
  assert.equal(synthetic.metrics!.Language, 0);
  assert.ok(rows.every(r => !r.date && r.trials === undefined && r.cost === undefined && r.tokens === undefined));
  const incomplete = rows.find(r => r.model === phi)!;
  assert.equal(incomplete.metrics!.Language, (15.888 + 10) / 2);
  assert.ok(!('suite:connections' in incomplete.metrics!));
  assert.equal(rows.reduce((n, r) => n + Object.keys(r.metrics!).filter(k => k.startsWith('suite:')).length, 0), 1169);
});

test('dated versions, effort settings and context lengths survive catalog resolution', () => {
  const resolve = makeResolver(board.aliases);
  const rows = fixture().run();
  const identities = rows.map(r => [resolve(r.model)?.id ?? '~' + r.model, r.setting]);
  assert.equal(new Set(identities.map(pair => JSON.stringify(pair))).size, rows.length);
  assert.equal(resolve('deepseek-r1')?.id, 'deepseek-r1');
  assert.equal(resolve('deepseek-v3')?.id, 'deepseek-v3');
  assert.equal(resolve('deepseek-v3-0324')?.id, 'deepseek-v3-mar-2025');
  assert.equal(resolve('claude-3-5-sonnet-20241022')?.id, 'claude-3-5-sonnet-october-2024');
  assert.equal(resolve('gemini-2.5-pro-exp-03-25')?.id, 'gemini-2-5-pro-mar-2025');
  assert.equal(resolve('gemini-2.0-flash-exp')?.id, 'gemini-2-0-flash-dec-2024');
  assert.notEqual(resolve('gemini-exp-1206')?.id, resolve('gemini-2.0-flash-exp')?.id);
  assert.notEqual(resolve('phi-3-mini-128k-instruct')?.id, resolve('phi-3-mini-4k-instruct')?.id);
  assert.equal(resolve('olmo-2-1124-13b-instruct')?.id, 'olmo-2-1124-13b-instruct');
  const setting = (model: string) => rows.find(r => r.model === model)!.setting;
  assert.equal(setting('gemini-2.0-flash-lite-preview-02-05'), 'Gemini 2.0 Flash Lite Preview (2025-02-05)');
  assert.equal(setting('gemini-2.0-flash-lite'), 'Gemini 2.0 Flash Lite (001)');
  assert.equal(setting('claude-3-7-sonnet-thinking'), 'Claude 3.7 Sonnet Thinking (2025-02-19)');
  assert.equal(setting('claude-3-7-sonnet'), 'Claude 3.7 Sonnet (2025-02-19)');
  assert.equal(setting('o1-mini-2024-09-12'), 'o1-Mini (2024-09-12)');
  assert.equal(setting('o1-2024-12-17-high'), 'o1 High (2024-12-17)');
  for (const effort of ['Low', 'Medium', 'High'])
    assert.equal(setting('o3-mini-2025-01-31-' + effort.toLowerCase()), 'o3-Mini ' + effort + ' (2025-01-31)');
  const turbo = rows.filter(r => r.model.endsWith('-turbo'));
  assert.equal(turbo.length, 6);
  assert.ok(turbo.every(r => r.setting?.endsWith('Turbo')));
  assert.equal(resolve('meta-llama-3.1-70b-instruct-turbo')?.id, 'llama-3-1-70b-instruct');
  assert.equal(resolve('meta-llama-3.1-8b-instruct-turbo')?.id, 'llama-3-1-8b');
  assert.equal(resolve('llama-3.3-70b-instruct-turbo')?.id, 'llama-3-3-70b-instruct');
  assert.equal(resolve('qwen2.5-7b-instruct-turbo')?.id, 'qwen2-5-7b');
  assert.equal(resolve('qwen2.5-72b-instruct-turbo')?.id, 'qwen2-5-72b');
  assert.ok(!resolve('meta-llama-3.1-405b-instruct-turbo'));
});

test('changed editions, partial files and unverified identities fail before sync', () => {
  const a = fixture();
  assert.throws(() => a.run(categories.replace('web_of_lies_v2', 'theory_of_mind')), /category map/);
  assert.throws(() => a.run(JSON.stringify({ ...groups, 'Agentic Coding': [] })), /category map/);
  a.columns[1] = a.columns[2];
  assert.throws(a.run, /CSV columns/);
  const b = fixture();
  b.rows[0].pop();
  assert.throws(b.run, /CSV columns/);
  const c = fixture();
  c.rows[0][0] = 'gpt-5.1_high';
  assert.throws(c.run, /unknown/);
  c.rows[0][0] = c.rows[1][0];
  assert.throws(c.run, /duplicate/);
  c.rows.shift();
  assert.throws(c.run, /Missing/);
});

test('only the published Connections gap is allowed', () => {
  const { rows, columns, run } = fixture();
  const index = columns.indexOf('connections');
  const other = rows.find(r => r[0] !== phi)!;
  for (const bad of ['', ' ', '-', '-1', '101', 'NaN', 'Infinity', '0.4%', '1e1']) {
    other[index] = bad;
    assert.throws(run, /Invalid/);
  }
  other[index] = '0';
  rows.find(r => r[0] === phi)![index] = '0';
  assert.throws(run, /Connections coverage/);
});
