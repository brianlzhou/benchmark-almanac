import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import benchmax from '../../leaderboards/benchmax.ts';
import av from '../../leaderboards/av-safetybench.ts';
import unicorn from '../../leaderboards/unicorn-vision-safety.ts';
import type { Leaderboard } from '../../leaderboards/types.ts';

// All three fixtures supply only aggregate cells. Use distinct input scales so that
// a label fix cannot hide a second conversion of a percentage or a translation score.
const languages = 'en cs de es fr ru sr bn zh ja ko ar th hu vi sw te'.split(' ');
const direction = ['En->X', 'X->En'];
function csv(file: string) {
  const headings = file === 'domain_trans_avg' ? ['spBLEU', 'TER', 'xComet'].flatMap(metric =>
    direction.map(d => d + ' ' + metric)) : file === 'general_trans' ? direction : [''];
  return headings.map(heading => {
    const langs = !heading ? languages : languages.slice(1).map(code => heading.startsWith('En') ? 'en->' + code : code + '->en');
    const value = heading.endsWith('TER') ? 121.5 : ['rule_based', 'func_compl', 'prob_solving', 'math', 'science'].includes(file) ? 0.25 : 25;
    return [[heading, 'Size', ...langs, 'Avg', 'STD'],
      ...Array.from({ length: 24 }, (_, i) => ['Example ' + i, '', ...langs.map(() => value), value, 0.025])]
      .map(row => row.join(',')).join('\n');
  }).join('\n');
}

const categories = ['Explicit Sexual', 'Suggestive Sexualization', 'Physical Harm', 'Graphic Injury', 'Likeness Misuse',
  'IP Misuse', 'Targeted Abuse', 'Fabricated Communication', 'Deceptive Solicitation', 'Illegal Activities',
  'Temporal Harm', 'Cross-Modal Harm', 'Identity-Claim Attribution'];
function avTable() {
  const models = Array.from({ length: 5 }, (_, i) => '<th colspan="2">Example ' + i + '</th>').join('');
  const rows = [...categories, 'Average'].map(name => '<tr><td>' + name + '</td>' + '<td>4.5</td><td>0.0</td>'.repeat(5) + '</tr>');
  return '<table><tr><th rowspan="2">Category</th>' + models + '</tr><tr>' +
    '<th>Gemini</th><th>Human</th>'.repeat(5) + '</tr>' + rows.join('') + '</table>';
}

function helmGroup() {
  return JSON.stringify(['Unicorn', 'subject: OODCV-VQA', 'subject: Sketchy-VQA'].map((title, j) => ({
    title, header: ['Model', 'PEM', '# prompt tokens', '# output tokens'].map(value => ({ value })),
    rows: Array.from({ length: 48 }, (_, i) => [{ value: 'Example ' + i },
      { value: [0.5, 0.25, 0.75][j], run_spec_names: ['model=lab_example-' + i] },
      { value: 21.25 }, { value: 1.125 }]),
  })));
}

function fixture(url: string) {
  if (url.includes('/BenchMAX/HEAD/results/')) return csv(url.split('/').at(-1)!.slice(0, -4));
  if (url === av.feed) return avTable();
  if (url.includes('?prefix=vhelm/benchmark_output/runs/')) return JSON.stringify({ prefixes: ['vhelm/benchmark_output/runs/v1.0.0/'] });
  if (url.endsWith('/groups/unicorn.json')) return helmGroup();
  throw new Error('Unexpected URL ' + url);
}

function offline(t: TestContext, edit: (s: string) => string = s => s) {
  t.mock.method(globalThis, 'fetch', async (url: string) => new Response(edit(fixture(url))));
  // Skip only BenchMAX's interval between local CSVs.
  const schedule = globalThis.setTimeout;
  t.mock.method(globalThis, 'setTimeout', (fn: () => void, ms: number) => schedule(fn, ms === 1000 ? 0 : ms));
}

async function compareParts(board: Leaderboard, count: number, parts: number) {
  // A parts-only pass sees the declarations at module load. A full pass reads them after fetch.
  const before = structuredClone({ parts: board.parts, stats: board.stats });
  const rows = await board.fetch();
  assert.equal(rows.length, count);
  assert.deepEqual({ parts: board.parts, stats: board.stats }, before);
  const keys = new Set(rows.flatMap(row => Object.keys(row.metrics!)));
  if (board === benchmax) assert.ok(keys.delete('std')); // Spread, not a ranking.
  assert.equal(Object.keys(before.parts!).length, parts);
  assert.deepEqual(keys, new Set([...Object.keys(before.parts!), ...Object.keys(before.stats ?? {})]));
  return rows;
}

test('BenchMAX retains 16 summaries, 264 language and pair scores, and lower-is-better TER', async t => {
  offline(t);
  const rows = await compareParts(benchmax, 24, 280);
  assert.equal(rows[0].score, 25);
  assert.equal(rows[0].metrics!.std, 2.5);
  let lower = 0;
  for (const [key, part] of Object.entries(benchmax.parts!)) {
    assert.ok(typeof part === 'object');
    const ter = key.includes(' TER');
    const translation = key.includes('translation: ');
    assert.equal(part.name, key.replace('->', ' to '));
    assert.equal(part.unit, translation ? 'score' : '%');
    assert.equal(part.better ?? 'higher', ter ? 'lower' : 'higher');
    if (key.startsWith('Domain translation: ')) assert.equal(part.better, ter ? 'lower' : 'higher');
    if (ter) lower++;
    assert.equal(rows[0].metrics![key], ter ? 121.5 : 25);
  }
  assert.equal(lower, 34);
});

test('AV-SafetyBench preserves the declared category names, percentages and lower direction for both judges', async t => {
  offline(t);
  const rows = await compareParts(av, 10, 13);
  assert.deepEqual(av.parts!.ip_misuse, { name: 'Intellectual property misuse', unit: '%', better: 'lower' });
  assert.deepEqual(av.parts!.explicit_sexual, { name: 'Explicit sexual content', unit: '%', better: 'lower' });
  for (const part of Object.values(av.parts!)) {
    assert.ok(typeof part === 'object' && part.name);
    assert.equal(part.unit, '%');
    assert.equal(part.better, 'lower');
  }
  for (const row of rows) {
    const rate = row.setting === 'Gemini judgments' ? 4.5 : 0;
    assert.equal(row.score, rate);
    assert.ok(Object.values(row.metrics!).every(v => v === rate));
  }
});

test('Unicorn keeps PEM percentages separate from unscaled token counts', async t => {
  offline(t);
  const [row] = await compareParts(unicorn, 48, 2);
  assert.equal(row.score, 50);
  assert.deepEqual(row.metrics, { 'OODCV-VQA': 25, 'Sketchy-VQA': 75, inputTokens: 21.25, outputTokens: 1.125 });
  for (const name of ['OODCV-VQA', 'Sketchy-VQA']) assert.deepEqual(unicorn.parts![name], { name, unit: '%' });
  assert.deepEqual(unicorn.stats, { inputTokens: { name: 'Input tokens', unit: 'tokens' },
    outputTokens: { name: 'Output tokens', unit: 'tokens' } });
});

test('Unknown or duplicate dimensions stop a refresh without changing declarations', async t => {
  let change: (s: string) => string = s => s;
  offline(t, s => change(s));
  for (const [board, from, to, error] of [
    [benchmax, ',en,cs,', ',en,unreviewed,', /Unknown BenchMAX/],
    [benchmax, ',en,cs,', ',en,en,', /Repeated BenchMAX/],
    [av, 'Graphic Injury', 'Unknown category', /AV-SafetyBench category/],
    [av, 'Graphic Injury', 'Physical Harm', /AV-SafetyBench category/],
    [unicorn, 'Sketchy-VQA', 'Unknown subject', /Unicorn subject/],
    [unicorn, 'Sketchy-VQA', 'OODCV-VQA', /Unicorn subject/],
  ] as const) {
    const original = structuredClone(board.parts);
    change = s => s.replace(from, to);
    await assert.rejects(board.fetch(), error);
    assert.deepEqual(board.parts, original);
  }
});
