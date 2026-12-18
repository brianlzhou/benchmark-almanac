import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { taskGroups } from '../../leaderboards/realtime-bench-2-0.ts';
import { realtimeEntries } from './realtime-bundle.ts';

const names = ['Skydive', 'GPT-6.3 Astra', 'Claude Opus 5.5', 'Claude Fable 5.2', 'Gemini 4 Hydrogen', 'Gemini 4 Carbon', 'Gemini 4 Neon'];
const catalog = Object.entries(taskGroups).flatMap(([domain, ids]) => ids.map(id => ({ id, title: id, domain })));
const entries = names.map((name, i) => {
  const id = name.toLowerCase().replaceAll(' ', '-');
  const category = { total: 5, solved: i === 0 ? 1 : 0, latencyMean: 1.456 };
  return {
    id, model: id, name, provider: 'Test lab',
    overall: { total: 15, solved: i === 0 ? 3 : 0, latencyMean: 1.456 },
    domains: { Work: category, Life: category, Play: category },
    tasks: Object.fromEntries(catalog.map(({ id }, t) => [id, i === 0 && t % 5 === 0])),
  };
});
const old = 'first="2026-12-16",one=[{id:"skydive",singleRun:!0,cohort:"single-run",categories:{web:{},game:{}}}],' +
  'earlier={updated:first,entries:one}';
const minified = (v: unknown) => JSON.stringify(v).replace(/"([\w]+)":/g, '$1:').replaceAll(':true', ':!0').replaceAll(':false', ':!1');
const current = 'stamp="2026-12-17",two=' + minified(entries) + ',latest={updated:stamp,entries:two}';
const source = 'list=' + minified(catalog) + ',meta={tasks:list},' + current + ',' + old;
const html = '<script src="/assets/index-demo_1.js"></script><span>Updated 2026-12-17</span>' +
  '<table><tr><th>#</th><th>Agent</th><th>Success rate</th><th>E2E Latency</th><th>Release date</th></tr>' +
  names.map((name, i) => {
    const label = name + (i === 0 ? '' : ' (Turn-based agent)');
    return '<tr><td>' + (i + 1) + '</td><td title="' + label + ' · Test lab">' + label +
      '</td><td>' + (i === 0 ? '20.0' : '0.0') + '%</td><td>1.46s</td><td>2026-12-11</td></tr>';
  }).join('') + '</table>';
const read = () => board.fetchWithTables!(n => n.toLowerCase(), '2026-12-18');

test('Realtime-Bench 2.0 reads all four aggregates and the matrix without mixing dates or editions', async t => {
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(url);
    return new Response(url === board.url ? html : source);
  });
  const { rows, tables } = await read();
  assert.deepEqual(requests, ['https://realtimeagents.org/leaderboard/?version=2.0', 'https://realtimeagents.org/assets/index-demo_1.js']);
  assert.equal(rows.length, 7);
  assert.equal(rows[0].reportedRelease, '2026-12-11');
  assert.equal(rows[0].date, undefined);
  assert.equal(rows[0].score, 20);
  assert.equal(rows[0].harness, 'Streaming agent');
  assert.equal(rows[1].harness, 'Turn-based agent');
  assert.equal(rows[1].score, 0);
  assert.deepEqual(rows[0].metrics, {
    solved: 3, total: 15, latency: 1.456,
    work: 20, workSolved: 1, workTotal: 5, workLatency: 1.456,
    life: 20, lifeSolved: 1, lifeTotal: 5, lifeLatency: 1.456,
    play: 20, playSolved: 1, playTotal: 5, playLatency: 1.456,
  });
  const [matrix] = tables[board.benchmark];
  assert.equal(matrix.columns.length, 15);
  assert.equal(matrix.rows[0].model, undefined);
  assert.equal(matrix.rows[1].model, 'gpt-6.3 astra');
  assert.equal(matrix.rows[0].values.filter(Boolean).length, 3);
  assert.match(matrix.locator, /2026-12-17/);
  assert.equal(realtimeEntries(source, '1.0', '2026-12-18').date, '2026-12-16');
  assert.equal(realtimeEntries(old + ',' + current, '2.0', '2026-12-18').date, '2026-12-17');
});

test('Realtime-Bench 2.0 rejects ambiguous bindings, edition or group changes, invalid measurements and roster loss', async t => {
  let bundle = source;
  t.mock.method(globalThis, 'fetch', async (url: string) => new Response(url === board.url ? html : bundle));
  for (bundle of [
    old, source + ',' + current, source.replace('stamp,entries:two', 'first,entries:two'),
    source.replace('entries:two', 'entries:one'), source.replace('2026-12-17', '2026-12-20'),
    source.replace('2026-12-17', '2026-11-31'), source.replace('2026-12-17', '2026-12-16'),
    source.replace('overall:{', 'cohort:"single-run",overall:{'), source.replace('tasks:list', 'tasks:other'),
    source.replace('domain:"Work"', 'domain:"Life"'), source.replace('total:15', 'total:50'),
    source.replace('solved:3', 'solved:4'), source.replace('solved:1', 'solved:0'),
    source.replace('latencyMean:1.456', 'latencyMean:-1'), source.replace('latencyMean:1.456', 'latencyMean:1e999'),
    source.replace('tasks:{rt_', 'tasks:{extra:!1,rt_'), source.replace('tasks:{rt_', 'tasks:{foreign_'),
    source.replace(':!0', ':1'), source.replace('name:"Skydive"', 'name:"Claude Opus 5.5"'),
    source.replace(minified(entries), minified(entries.slice(1))), source.replace(minified(entries[1]), minified(entries[0])),
    source.replaceAll('gemini-4-neon', 'new-model').replaceAll('Gemini 4 Neon', 'New model'),
  ]) {
    assert.notEqual(bundle, source);
    await assert.rejects(read(), /Realtime-Bench/);
  }
});

test('Realtime-Bench 2.0 stops on a stale rendered page or a missing or ambiguous script reference', async t => {
  let page = html;
  t.mock.method(globalThis, 'fetch', async (url: string) => new Response(url === board.url ? page : source));
  for (page of ['', html + html, html.replace('20.0%', '40.0%'), html.replace('1.46s', '1.40s'),
    html.replace('2026-12-17', '2026-12-16'), html.replace('2026-12-11', '2027-01-01'),
    html.replace('Test lab', 'Another lab'), html.replace('src="/', 'src="https://example.org/')]) {
    await assert.rejects(read(), /Realtime-Bench/);
  }
});
