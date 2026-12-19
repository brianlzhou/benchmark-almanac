import assert from 'node:assert/strict';
import { test } from 'node:test';
import { editions, legalAreaPath, legalResearchParts, legalResearchRows, type Shard } from './vals-legal-research.ts';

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
  const parts = Object.entries(legalResearchParts(id));
  const names: string[] = [];
  const example = (n: number) => Object.fromEntries(parts.map(([key], j) => [key, (n + j) % 101]));
  for (const [k, part] of parts) if (part.group === 'Practice area')
    Object.assign(metadata.tasks, { [k]: part.name, ['weighted_pass__' + k]: part.name });
  function grid(category: boolean) {
    const columns = parts.filter(([, part]) => (part.group !== 'Practice area') === category).reverse();
    if (!columns.length) return '';
    const module = id === v1 ? 'LegalResearchCharts' : 'LegalResearchV2Charts';
    const component = category ? 'CategoryAllPassHeatmap' : 'AreaAllPassHeatmap';
    const title = category ? 'Reasoning Type' : 'Area of Law';
    const props = JSON.stringify({ title: [0, 'All-Pass Accuracy by Model and ' + title],
      dimensionLabel: [0, category ? 'Reasoning type' : 'Area of law'] }).replaceAll('"', '&quot;');
    const headers = columns.map(([, part]) => '<span class="min-w-0">' +
      (part.group === 'Overlay flag' ? '▲ ' : '') + part.name.replace('&', '&amp;') + '</span>').join('');
    const data = names.map((name, i) => '<div title="' + name + '"><span class="truncate">' + name + '</span></div>' +
      columns.map(([k]) => '<div class="tabular-nums">' + example(i)[k] + '</div>').join('')).reverse().join('');
    return '<astro-island component-url="/_astro/' + module + '.js" component-export="' + component + '" props="' + props + '">' +
      '<strong>All-Pass Accuracy by Model and ' + title + '</strong><div><div>' + headers + data +
      '</div></div><span>100% all-pass</span></astro-island>';
  }
  const html = () => grid(false) + grid(true);
  const tasks = { overall: {} as Record<string, ReturnType<typeof run>> };
  const cell = (text: string) => ({ text, html: '' });
  const table = [['Rank', 'Model', 'All-Pass', 'Cost / Test', 'Tokens / Test', 'Duration / Test'].map(cell)];
  const previous: Shard = { rows: [], others: [] };
  function add(key: string, name: string, score: number, stored = true) {
    const unlinked = key === 'openai/gpt-6.2-astra-law';
    const path = '/models/' + key.replace('/', '_');
    names.push(name);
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
    bucket.push([id, name, null, null, score, null, 1, 3, { latency: 1, turns: 2, ...example(names.length - 1) }, { link, low, high }]);
  }
  add('google/gemini-4-carbon', 'Carbon', id === v1 ? 55.77 : 63.94);
  add('amazon/ergo-1.0', 'Ergo 1.0', 42);
  add('amazon/ergo-1.0-2026-12-11', dated, 38.94);
  add('openai/gpt-6.3-astra', 'GPT-6.3 Astra', 39);
  if (id === v1) add('openai/gpt-6.2-astra-law', 'Astra for Law', 53.85);
  for (let n = table.length; n <= e.floor; n++) add('test/run-' + n, 'Demo ' + n, 30);
  const read = (target: keyof typeof editions = id, store = previous, other = structuredClone({ metadata, tasks }), page = html(), aggregate?: unknown) =>
    legalResearchRows(target, [table], [{ metadata, tasks }, other], store,
      name => name === dated || name === 'Astra for Law' ? null : { id: name }, page, aggregate);
  return { add, read, metadata, tasks, table, previous, html, example };
}

test('v1 reads only the same public aggregate named in the preload and chart', () => {
  const path = '/_astro/benchmark_view_legal_research.abc-123.json';
  const page = '<link rel="preload" href="' + path + '" as="fetch" crossorigin="anonymous">' +
    '&quot;benchmarkViewUrl&quot;:[0,&quot;' + path + '&quot;]';
  const runs = { 'openai/astra-for-law': {} };
  assert.equal(legalAreaPath(page, {}), undefined);
  assert.equal(legalAreaPath(page, runs), path);
  for (const other of ['', page + page, page.replace('abc-', 'bad-'), page.replaceAll(path, 'https://bad.example' + path),
    page.replaceAll('legal_research.', 'legal_research_v2.')]) assert.throws(() => legalAreaPath(other, runs), /aggregate URL/);
});

test('v1 joins both Astra for Law heatmap rows by their eight keyed percentages', () => {
  const f = fixture(v1);
  const old = 'openai/gpt-6.2-astra-law';
  const linked = 'openai/astra-for-law';
  f.add(linked, 'Astra for Law', 58.17, false);
  const last = f.table.at(-1)!;
  last[3].text = '$23.73';
  f.tasks.overall[linked].cost_per_test = 23.73;
  const other = structuredClone({ metadata: f.metadata, tasks: f.tasks });
  Object.assign(other.tasks.overall[linked], { provider: 'OpenAI', reasoning_effort: 'max' });
  const fields = Object.keys(legalResearchParts(v1));
  const index = (k: string) => f.metadata.models.indexOf(k);
  const areas = Object.fromEntries(fields.map(field => [field,
    Object.fromEntries([old, linked].map(k => [k, { accuracy: f.example(index(k))[field] + 0.1 }]))]));
  const aggregate = { metadata: other.metadata, tasks: { ...structuredClone(other.tasks), ...areas } };
  const read = () => f.read(v1, f.previous, other, f.html(), aggregate);
  const result = read();
  assert.equal(result.length, 108);
  assert.equal(result[index(old)].link, undefined);
  assert.equal(result[index(old)].setting, undefined);
  assert.equal(result.at(-1)?.setting, 'max');
  assert.equal(result.at(-1)?.link, 'https://www.vals.ai/models/openai_astra-for-law');
  for (const field of fields) for (const k of [old, linked])
    assert.equal(result[index(k)].metrics?.[field], f.example(index(k))[field]);
  assert.throws(() => f.read(v1, f.previous, other), /aggregate revision/);
  aggregate.tasks.overall[old].latency++;
  assert.throws(read, /aggregate revision/);
  aggregate.tasks.overall[old].latency--;
  areas.health[linked].accuracy++;
  assert.throws(read, /ambiguous v1 law heatmap/);
  areas.health[linked].accuracy--;
  last[3].text = '$2.75';
  assert.throws(read, /linked law entry/);
  last[3].text = '$23.73';
  last[1].html = '<a href="/models/openai_other"></a>';
  assert.throws(read, /law entry/);
  last[1].html = '<a href="/models/openai_astra-for-law"></a>';
  for (const field of fields) areas[field][linked] = areas[field][old];
  assert.throws(read, /ambiguous v1 law heatmap/);
});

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
    assert.deepEqual(results[0].metrics, { latency: 1, turns: 2, ...f.example(0) });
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

for (const id of [v1, v2] as const) {
  test(id + ' matches all displayed scores by name despite reversed columns and rows', () => {
    const f = fixture(id);
    const rows = f.read();
    assert.equal(Object.keys(legalResearchParts(id)).length, id === v1 ? 8 : 13);
    assert.deepEqual(rows[2].metrics, { latency: 1, turns: 2, ...f.example(2) });
    assert.equal(rows[0].metrics?.administrative_regulatory, 0);
    assert.equal(rows[0].metrics?.temporal_validity, id === v1 ? undefined : 12);
    assert.equal(rows[0].metrics?.reconciliation, id === v1 ? undefined : 11);
    f.add('test/preview', 'Preview (09/26)', 20, false);
    assert.equal(f.read().at(-1)?.model, 'Preview');
    assert.equal(f.read().at(-1)?.metrics?.family, f.example(rows.length).family);
  });

  test(id + ' rejects missing grids, changed labels, invalid scores and conflicting stored data', () => {
    const f = fixture(id);
    const page = f.html();
    const reject = (changed: string) => {
      assert.notEqual(changed, page);
      assert.throws(() => f.read(id, f.previous, undefined, changed), /heatmap|Heatmap|stored metrics/);
    };
    reject('');
    reject(page + page);
    reject(page.replace('Area of Law', 'Weighted Pass'));
    reject(page.replace('Family', 'Health'));
    reject(page.replace('title="Carbon"', 'title="Wrong model"'));
    reject(page.replaceAll('Carbon', 'Ergo 1.0'));
    reject(page.replaceAll('Carbon', 'Unknown'));
    reject(page.replace(/<div class="tabular-nums">\d+<\/div>/, ''));
    for (const v of ['-1', '1.5', '101', '0%', 'N/A', ''])
      reject(page.replace(/(<div class="tabular-nums">)\d+/, (_, start) => start + v));
    if (id === v2) {
      reject(page.replace('▲ Reconciliation', 'Reconciliation'));
      reject(page.replace('CategoryAllPassHeatmap', 'WeightedHeatmap'));
    }
    f.previous.rows[0][8]!.health++;
    assert.throws(() => f.read(), /stored metrics/);
    delete f.previous.rows[0][8]!.health;
    assert.throws(() => f.read(), /stored heatmap coverage/);
    for (const r of [...f.previous.rows, ...f.previous.others])
      for (const k of Object.keys(legalResearchParts(id))) delete r[8]![k];
    assert.throws(() => f.read(), /initial heatmap snapshot/);
  });
}

test('v2 keeps the Helium reasoning effort and rejects a changed provider or effort', () => {
  const f = fixture(v2);
  const key = 'google/gemini-helium';
  f.add(key, 'Gemini Helium', 62.02, false);
  const other = structuredClone({ metadata: f.metadata, tasks: f.tasks });
  const detail = other.tasks.overall[key];
  const read = () => f.read(v2, f.previous, other);
  assert.throws(read, /Helium configuration/);
  Object.assign(detail, { provider: 'Google', reasoning_effort: 'high' });
  assert.equal(read().at(-1)?.setting, 'high');
  Object.assign(detail, { reasoning_effort: 'low' });
  assert.throws(read, /Helium configuration/);
  Object.assign(detail, { provider: 'Other', reasoning_effort: 'high' });
  assert.throws(read, /Helium configuration/);
});
