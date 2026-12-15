import assert from 'node:assert/strict';
import { test } from 'node:test';
import { editions, legalResearchRows, type Shard } from './vals-legal-research.ts';

const v1 = 'legal-research-bench';
const v2 = 'legal-research-bench-v2';
const dated = 'Ergo 1.0 (12/11/26)';
const run = (accuracy: number) => ({
  accuracy, latency: 1, stderr: 1, harness: null, cost_per_test: 1, token_tasks_measured: 200,
  token_totals: { input_tokens: 2000, output_tokens: 600 },
  turn_metrics: { avg_turns: 2, tasks_measured: 199, avg_query_seconds: 0.5, median_query_seconds: 0.4 },
});
function fixture(id: keyof typeof editions) {
  const e = editions[id];
  const metadata = {
    version: e.version, benchmark_id: e.id, slug: e.slug, benchmark: e.title, family: 'legal_research',
    runner: 'external', mode: 'agentic', dataset_type: 'private', token_tasks_measured: 208, use_cost_per_test: true,
    tasks: { overall: 'Overall', weighted_pass: 'Weighted Pass' }, models: [] as string[], total_models: 0,
  };
  const tasks = { overall: {} as Record<string, ReturnType<typeof run>> };
  const cell = (text: string) => ({ text, html: '' });
  const table = [['Rank', 'Model', 'All-Pass', 'Cost / Test', 'Tokens / Test', 'Duration / Test'].map(cell)];
  const previous: Shard = { rows: [], others: [] };
  function add(key: string, name: string, score: number, stored = true) {
    const unlinked = name === 'Astra for Law';
    const path = '/models/' + key.replace('/', '_');
    metadata.models.push(key);
    metadata.total_models++;
    tasks.overall[key] = run(score);
    const row = [String(table.length), name, score.toFixed(2) + '%', '$1.00', '13', '1s'].map(cell);
    if (!unlinked) row[1].html = '<a href="' + path + '"></a>';
    table.push(row);
    if (!stored) return;
    const link = unlinked ? undefined : 'https://www.vals.ai' + path;
    const low = Number((score - 1.96).toPrecision(5));
    const high = Number((score + 1.96).toPrecision(5));
    const bucket = unlinked || name === dated ? previous.others : previous.rows;
    bucket.push([id, name, null, null, score, null, 1, 3, { latency: 1, turns: 2 }, { link, low, high }]);
  }
  add('google/gemini-4-carbon', 'Carbon', id === v1 ? 55.77 : 63.94);
  add('amazon/ergo-1.0', 'Ergo 1.0', 42);
  add('amazon/ergo-1.0-2026-12-11', dated, 38.94);
  add('openai/gpt-6.3-astra', 'GPT-6.3 Astra', 39);
  if (id === v1) add('openai/gpt-6.2-astra-law', 'Astra for Law', 53.85);
  for (let n = table.length; n <= e.floor; n++) add('test/run-' + n, 'Demo ' + n, 30);
  const read = (target: keyof typeof editions = id, store = previous, other = structuredClone({ metadata, tasks })) =>
    legalResearchRows(target, [table], [{ metadata, tasks }, other], store,
      name => name === dated || name === 'Astra for Law' ? null : { id: name });
  return { add, read, metadata, tasks, table, previous };
}

test('distinct slugs and dataset IDs protect the two All-Pass leaderboards', () => {
  assert.deepEqual([editions[v1].slug, editions[v1].id], ['legal_research_v1', 'legal_research']);
  assert.deepEqual([editions[v2].slug, editions[v2].id], ['legal_research', 'legal_research_v2']);
  assert.throws(() => fixture(v2).read(v1), /edition/);
  assert.throws(() => fixture(v1).read(v2), /edition/);
  const f = fixture(v2);
  f.metadata.benchmark_id = 'legal_research';
  assert.throws(() => f.read(), /edition/);
});

for (const id of [v1, v2] as const) {
  test(id + ' preserves sparse historical fields and permits coherent growth after review', () => {
    const f = fixture(id);
    const copy = structuredClone(f.previous);
    const results = f.read();
    assert.equal(results.length, id === v1 ? 107 : 43);
    assert.equal(results[2].model, dated);
    assert.equal(results[0].tokens, 3);
    assert.deepEqual(results[0].metrics, { latency: 1, turns: 2 });
    f.add('test/next', 'Next', 28, false);
    const more = f.read();
    assert.equal(more.length, results.length + 1);
    assert.equal(more.at(-1)?.metrics?.['turn_metrics:tasks_measured'], 199);
    assert.deepEqual(f.previous, copy);
  });
  test(id + ' rejects mixed chart copies, missing data, duplicate links and a new scoring column', () => {
    const f = fixture(id);
    const other = structuredClone({ metadata: f.metadata, tasks: f.tasks });
    other.metadata.version = id === v1 ? '2' : '1';
    assert.throws(() => f.read(id, f.previous, other), /edition/);
    const g = fixture(id);
    g.table.pop();
    assert.throws(() => g.read(), /coverage/);
    const h = fixture(id);
    h.table[2][1].html = h.table[1][1].html;
    assert.throws(() => h.read(), /chart join/);
    const i = fixture(id);
    i.table[0][2].text = 'Weighted Pass';
    assert.throws(() => i.read(), /All-Pass/);
  });
  test(id + ' rejects equal-size replacements, repricing and changes to past measurements', () => {
    const f = fixture(id);
    f.previous.rows.at(-1)![9]!.link = 'https://www.vals.ai/models/test_missing';
    assert.throws(() => f.read(), /missing stored model/);
    const g = fixture(id);
    g.previous.rows[0][6] = 10;
    assert.throws(() => g.read(), /stored price/);
    const h = fixture(id);
    h.tasks.overall['google/gemini-4-carbon'].latency = 3;
    assert.throws(() => h.read(), /stored metrics/);
    const i = fixture(id);
    i.table[1][2].text = '23.00%';
    assert.throws(() => i.read(), /score/);
  });
}
test('unreviewed initial projections fail before adoption', () => {
  assert.throws(() => fixture(v2).read(v2, { rows: [], others: [] }), /initial snapshot/);
  assert.throws(() => fixture(v1).read(v1, { rows: [], others: [] }), /previous coverage/);
});
