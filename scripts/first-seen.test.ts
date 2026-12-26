import assert from 'node:assert/strict';
import { test } from 'node:test';
import deepfinance from './leaderboards/deepfinance.ts';
import { rematchedParticipants } from './lib/models.ts';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

type Scores = Parameters<typeof snapshot>[0];
type Row = Scores['rows'][number];
const board = 'livebench-2-0';
const source = { url: 'https://livebench.ai', feed: 'https://livebench.ai/data/table.csv' };
const catalog = [{ id: 'muse-ember-1-1', name: 'Muse Ember 1.1' }, { id: 'muse-ember' }];
const old: Row = [board, 'muse-ember-1.1', 'max', null, 69.88, null];
const current: Row = [board, 'muse-ember-1-1', 'max', null, 69.88, '2026-12-03'];
const key = (r: Row) => rowKey(r[0], r[1], r[2], r[3]);
const scores = (rows: Row[], others: Row[] = [], facts: Scores['boards'][string] = source): Scores =>
  ({ boards: { [board]: facts }, rows, others });
const before = snapshot(scores([], [old]), catalog);
const after = snapshot(scores([current]), catalog);
const since = '2026-11-01', first = '2026-12-09', day = '2026-12-15';
const prior: Ledger['rows'][number] = [board, '~muse-ember-1.1', 'max', null, first];
function ledger(...rows: Ledger['rows']): Ledger {
  return { about: '', since, updated: first, boards: {}, columns: [], rows };
}

test('Mistral v0.3 attribution carries the original HELM day only for the reviewed Instruct run', () => {
  const base = 'mistral-7b-v0-3', instruct = 'mistral-7b-instruct-v0-3';
  const release = '2024-05-22', prior = '2023-09-27', board = 'legalbench';
  const a: Row = [board, base, null, null, 33.1, prior, null, 9, { latency: 0.48872 }, { source: 'helm' }];
  const b = a.with(1, instruct).with(5, release) as Row;
  const view = (rows: Row[], date = release, secondary = source.feed, root = source.url, others: Row[] = []) =>
    snapshot({ boards: { [board]: { ...source, url: root, sources: { helm: { ...source, feed: secondary } } } }, rows, others },
      [{ id: base, released: date }, { id: instruct, released: release }]);
  const start = view([a], prior), end = view([b]);
  const data = ledger([board, base, null, null, first]);
  assert.deepEqual(updateLedger(data, start, end, day).rows, []);
  assert.deepEqual(data.rows, [[board, base, null, null, first], [board, instruct, null, null, first]]);
  assert.deepEqual(updateLedger(ledger(), end, start, day, start.annotated).rows, []);
  assert.deepEqual(updateLedger(ledger(), end, start, day, view([b]).annotated).rows, [key(a)]);
  for (const s of [
    view([a, a], prior), view([a], release), view([a], prior, 'another feed'), view([a], prior, source.feed, 'another page'),
    view([a.with(4, 31) as Row], prior), view([a.with(9, { source: 'helm', run: first }) as Row], prior),
    view([a], prior, source.feed, source.url, [[board, instruct, null, null, 33.1, null, null, 9, { latency: 0.48872 }, { source: 'helm' }]]),
  ]) assert.deepEqual(newPosts(s, end, new Set()).rows, [key(b)]);
  for (const changed of [
    b.with(5, prior), b.with(4, 33.2), b.with(6, 1), b.with(7, 10), b.with(8, { latency: 0.49 }),
    b.with(2, 'zero-shot'), b.with(3, 'other'), b.with(9, { source: 'helm', link: 'new' }), b.with(9, {}),
  ]) assert.deepEqual(newPosts(start, view([changed as Row]), new Set()).rows, [key(changed as Row)]);
  assert.deepEqual(newPosts(start, view([a, b]), new Set()).rows, [key(b)]);
  assert.deepEqual(newPosts(start, view([b, b]), new Set()).rows, [key(b)]);
});

test('Open Portuguese restores the owner of only one of two equal scores without borrowing a date', () => {
  const base = 'mistral-7b-v0-3', instruct = 'mistral-7b-instruct-v0-3', fork = 'MaziyarPanahi/Mistral-7B-v0.3';
  const board = 'open-portuguese-llm-leaderboard', prior = '2023-09-27', release = '2024-05-22';
  const root = 'https://huggingface.co/datasets/eduagarcia-temp/llm_pt_leaderboard_raw_results/tree/main/';
  const a: Row = [board, base, 'bfloat16', null, 62.05, prior, null, null, { evalTime: 3751.7 },
    { run: release, link: root + 'mistralai/Mistral-7B-v0.3', params: 7.25 }];
  const b: Row = [board, base, 'bfloat16', null, 62.05, prior, null, null, { evalTime: 3837.5 },
    { run: '2024-05-26', link: root + fork, params: 7.25 }];
  const kept = a.with(5, release) as Row;
  const restored = b.with(1, fork).with(5, '2024-05-26').with(9, { link: root + fork, params: 7.25 }) as Row;
  const view = (rows: Row[], others: Row[] = []) => snapshot({ boards: { [board]: source }, rows, others },
    [{ id: base, released: others.length ? release : prior }, { id: instruct, released: release }]);
  const end = view([kept], [restored]), pending = [rowKey(board, '~' + fork, 'bfloat16', null)];
  for (const rows of [[a, b], [b, a]]) {
    const data = ledger([board, base, 'bfloat16', null, first]);
    assert.deepEqual(updateLedger(data, view(rows), end, day).rows, []);
    assert.equal(data.rows.length, 1);
  }
  for (const rows of [[a], [b], [b, b], [a, b, b], [a.with(8, { evalTime: 3800 }) as Row, b]]) {
    assert.deepEqual(newPosts(view(rows), end, new Set()).rows, pending);
  }
  for (const next of [
    view([], [restored]), view([kept, kept], [restored]), view([kept], [restored, restored]),
    view([kept], [restored.with(5, release) as Row]), view([kept], [restored.with(9, { link: root + 'other' }) as Row]),
    view([kept], [restored.with(8, { evalTime: 3751.7 }) as Row]),
  ]) assert.deepEqual(newPosts(view([a, b]), next, new Set()).rows, pending);
});

test('an unlisted Mistral v0.3 fork must retain its repository link and run details', () => {
  const board = 'open-ita-llm-leaderboard', base = 'mistral-7b-v0-3', fork = 'MaziyarPanahi/Mistral-7B-v0.3';
  const prior = '2023-09-27', release = '2024-05-22';
  const a: Row = [board, base, 'bfloat16', null, 51.49, prior, null, null, { mmluIt: 52.05 }, { link: 'https://huggingface.co/' + fork }];
  const b = a.with(1, fork).with(5, null) as Row;
  const view = (rows: Row[], others: Row[]) => snapshot({ boards: { [board]: source }, rows, others },
    [{ id: base, released: others.length ? release : prior }, { id: 'mistral-7b-instruct-v0-3', released: release }]);
  const start = view([a], []), end = view([], [b]), data = ledger([board, base, 'bfloat16', null, first]);
  assert.deepEqual(updateLedger(data, start, end, day).rows, []);
  assert.deepEqual(data.rows[1], [board, '~' + fork, 'bfloat16', null, first]);
  for (const changed of [b.with(5, release), b.with(9, {}), b.with(8, { mmluIt: 55 })]) {
    assert.deepEqual(newPosts(start, view([], [changed as Row]), new Set()).rows, [rowKey(board, '~' + fork, 'bfloat16', null)]);
  }
});

test('a published label with no Mistral version keeps its old observation, including a missing date', () => {
  const base = 'mistral-7b-v0-3', board = 'pheb', name = 'Mistral-7B (version unspecified)';
  const release = '2024-05-22', prior = '2023-09-27';
  const a: Row = [board, base, 'CoT', null, 53.6, prior, null, null];
  const b: Row = [board, name, 'CoT', null, 53.6, null, null, null];
  const view = (rows: Row[], others: Row[]) => snapshot({ boards: { [board]: source }, rows, others },
    [{ id: base, released: others.length ? release : prior }, { id: 'mistral-7b-instruct-v0-3', released: release }]);
  const start = view([a], []), data = ledger();
  assert.deepEqual(updateLedger(data, start, view([], [b]), day).rows, []);
  assert.deepEqual(data.rows, []);
  for (const row of [b.with(4, 55), b.with(5, release), b.with(1, 'Mistral-7B'), b.with(2, 'zero-shot')]) {
    assert.equal(newPosts(start, view([], [row as Row]), new Set()).rows.length, 1);
  }
});

test('three MERA runs with one chat-template label need their own submission links', () => {
  const label = 'Mistral-7B-Instruct-v0.3', model = 'mistral-7b-instruct-v0-3';
  const feed = 'https://mera.a-ai.ru/en/text/leaderboard/1.0', mode = 'generative-scoring, chat template';
  const release = '2024-05-22', models = [{ id: model, name: label, released: release }];
  const view = (rows: Row[], others: Row[] = []) => snapshot({ boards: { mera: { url: feed, feed } }, rows, others }, models);
  const old: Row[] = [0.348, 0.358, 0.339].map((score, i) => [
    'mera', label, mode, null, score, null, null, null, { accuracy: 0.123 },
    { link: 'https://mera.a-ai.ru/ru/text/submits/' + (11257 + i) },
  ]);
  const next = old.map((r, i) => r.with(1, model).with(2, mode + ', submission ' + (11257 + i)).with(5, release) as Row);
  const original = view([], old), data = ledger(['mera', '~' + label, mode, null, first]);
  assert.deepEqual(updateLedger(data, original, view(next.toReversed()), day).rows, []);
  assert.equal(data.rows.length, 1);
  assert.equal(newPosts(view([], old.slice(1)), view(next), new Set()).rows.length, 3);
  for (const entry of [next[0].with(9, next[1][9]), next[0].with(4, 0.34), next[0].with(8, { accuracy: 0.12 })])
    assert.equal(newPosts(original, view(next.with(0, entry as Row)), new Set()).rows.length, 3);
});

test('EBench relinks the two TeX labels only when the published Test scores agree', () => {
  const feed = 'https://arxiv.org/html/2606.18239';
  const url = feed + '#S5.T2';
  for (const [label, id, released, score, partialScore] of [
    ['π 0 \\pi_{0}', 'pi0', '2024-10-31', 34.4, 50.9],
    ['π 0.5 \\pi_{0.5}', 'pi0-5', '2025-04-22', 41, 56.8],
  ] as const) {
    const models = [{ id, released }];
    const old: Row = ['ebench', label, null, null, score, null, null, null, { partialScore }];
    const next: Row = ['ebench', id, null, null, score, released, null, null, { partialScore, testSD: 1 }, { trials: 3 }];
    const previous = snapshot({ boards: { ebench: { url: feed, feed } }, rows: [], others: [old] }, models);
    const read = (row: Row, page = url) => snapshot({ boards: { ebench: { url: page, feed } }, rows: [row] }, models);
    const current = read(next);
    const data = ledger(['ebench', '~' + label, null, null, first]);
    assert.deepEqual(newPosts(previous, current, new Set()).rows, []);
    updateLedger(data, previous, current, day);
    assert.deepEqual(data.rows[1], ['ebench', id, null, null, first]);
    for (const changed of [
      read(next, feed + '#S5.T3'), read(next.with(4, score + 1) as Row),
      read(next.with(8, { partialScore: partialScore + 1 }) as Row),
      read(next.with(9, { trials: 2 }) as Row), read(next.with(2, 'Test-Mini') as Row),
    ]) assert.equal(newPosts(previous, changed, new Set()).rows.length, 1);
  }
});

test('PhAIL public tables retain the first DROID observation only for the same policy and measurements', () => {
  const id = 'phail-droid-everyday';
  const url = 'https://phail.ai/benchmark/droid';
  const charts = { url, feed: 'https://phail.ai/api/benchmark/droid/charts' };
  const link = 'https://phail.ai/model/mimic%20FLUX-mimic-x';
  const model = 'flux-mimic-x', label = 'FLUX-mimic-x', released = '2026-11-16';
  const metrics = { episodes: 230, speed: 2.91, ciLow: 64.9, ciHigh: 75.4, speedLow: 2.53, speedHigh: 3.37 };
  const info = { low: 64.9, high: 75.4 };
  const a: Row = [id, label, null, null, 70.2, null, null, null, metrics, info];
  const b: Row = [id, model, null, null, 70.2, released, null, null, { ...metrics, scoreMargin: 5.2 }, { ...info, link, trials: 230 }];
  function compare(next: Row, feed = url) {
    const data = ledger([id, '~' + label, null, null, '2026-11-26']);
    const oldBoard = snapshot({ boards: { [id]: charts }, rows: [], others: [a] }, []);
    const currentBoard = snapshot({ boards: { [id]: { url, feed } }, rows: [next] }, [{ id: model, name: label, released }]);
    updateLedger(data, oldBoard, currentBoard, '2026-12-22');
    return data.rows[1];
  }
  assert.deepEqual(compare(b), [id, model, null, null, '2026-11-26']);
  assert.equal(compare(b, 'https://example.org/'), undefined);
  assert.equal(compare(b.with(9, { ...info, link: 'https://example.org/', trials: 230 }) as Row), undefined);
  assert.equal(compare(b.with(8, { ...metrics, speedHigh: 3.41 }) as Row), undefined);
  assert.equal(compare(b.with(4, 70.3) as Row), undefined);
});

test('a verified rematch inherits a date, keeps its old key and never adds a post on retry', () => {
  const data = ledger([...prior]);
  assert.deepEqual(updateLedger(data, before, after, day), { rows: [], boards: [], mass: [] });
  assert.deepEqual(data.rows, [prior, [board, current[1], 'max', null, first]]);
  assert.equal(data.updated, day);
  const saved = structuredClone(data);
  updateLedger(data, before, after, '2026-12-16');
  updateLedger(data, after, before, '2026-12-17');
  assert.deepEqual(data, saved);
});

test('a rematch never invents a first day and uses the earliest known date at either key', () => {
  const data = ledger();
  updateLedger(data, before, after, day);
  assert.deepEqual(data, ledger());
  for (const date of ['2026-12-04', '2026-12-13']) {
    const data = ledger([...prior], [board, current[1], 'max', null, date]);
    updateLedger(data, before, after, day);
    assert.equal(data.rows.length, 2);
    assert.equal(data.rows[1][4], date < first ? date : first);
  }
});

test('a catalog addition can inherit an old day without dating other rows on its first day', () => {
  const data = ledger([...prior]);
  const start = snapshot(scores([], [old]), []);
  const end = snapshot(scores([current, [board, current[1], 'low', null]]), catalog);
  updateLedger(data, start, end, since);
  assert.deepEqual(data, ledger(prior));
  updateLedger(data, start, end, day);
  assert.deepEqual(data.rows, [prior, [board, current[1], 'max', null, first]]);
});

test('a rolling score can change, but a tie with a different model, setting or harness is a new post', () => {
  const changed: Row = [board, current[1], 'max', null, 68];
  const ties: Row[] = [
    [board, 'muse-ember', 'max', null, 69.88],
    [board, current[1], 'high', null, 69.88],
    [board, current[1], 'max', 'Codex', 69.88],
  ];
  const end = snapshot(scores([changed, ...ties]), catalog);
  assert.deepEqual(newPosts(before, end, new Set()).rows, ties.map(key));
  assert.deepEqual(newPosts(before, snapshot(scores([current], [old]), catalog), new Set()).rows, [key(current)]);
});

test('a new run or source stays distinct even with an identical model and score', () => {
  const details = { submitter: 'Team', agentOrg: 'Lab', models: ['muse-ember', 'muse-ember-1-1'], link: 'https://livebench.ai/run', source: 'a' };
  const facts = { ...source, sources: { a: source, b: source } };
  const start = snapshot(scores([], [[board, old[1], old[2], old[3], old[4], first, null, null, null, details]], facts), catalog);
  const posts = (changes: object = {}, boardFacts: Scores['boards'][string] = facts) => {
    const row: Row = [...current, null, null, null, { ...details, run: first, ...changes }];
    return newPosts(start, snapshot(scores([row], [], boardFacts), catalog), new Set()).rows;
  };
  assert.deepEqual(posts(), []);
  for (const change of [{ run: day }, { run: undefined }, { submitter: 'Other' }, { agentOrg: 'Other' },
    { models: ['muse-ember'] }, { link: 'https://livebench.ai/new' }, { source: 'b' }]) {
    assert.deepEqual(posts(change), [key(current)]);
  }
  for (const boardFacts of [{}, { ...facts, url: 'other' }, { ...facts, feed: 'other' },
    { ...facts, sources: { a: { ...source, url: 'other' } } }]) {
    assert.deepEqual(posts({}, boardFacts), [key(current)]);
  }
});

test('duplicate entries, ambiguous catalog names and unknown variants do not transfer dates', () => {
  const posts = (others: Row[], rows = [current], models: Parameters<typeof snapshot>[1] = catalog) =>
    newPosts(snapshot(scores([], others), models), snapshot(scores(rows), models), new Set()).rows;
  assert.deepEqual(posts([old, old]), [key(current)]);
  assert.deepEqual(posts([old], [current, current]), [key(current)]);
  assert.deepEqual(posts([old, [board, current[1], 'max', null]]), [key(current)]);
  assert.deepEqual(posts([old], [current], [...catalog, { id: 'another', aliases: [old[1]] }]), [key(current)]);
  for (const name of ['Muse Ember 11', 'Muse Ember 1.10', 'Muse Ember 1.1-latest', 'other/muse-ember-1.1', 'Muse Ember 1.1 (low)']) {
    assert.deepEqual(posts([[board, name, 'max', null, 69.88]]), [key(current)]);
  }
});

test('an exact repository path, a catalog alias and an explicit effort can resolve without hiding a new post', () => {
  const models = [...catalog, { id: 'model', aliases: ['Alias'], card: 'https://huggingface.co/owner/repo' }];
  const names = ['owner/repo', 'Alias', 'Muse Ember 1.1 (Max)', 'muse-ember', 'Muse Ember 1.1'];
  const others: Row[] = names.map((name, i) => [board, name, null, 'h' + i]);
  const rows: Row[] = ['model', 'model', current[1], 'muse-ember', current[1]].map((name, i) =>
    [board, name, i === 2 ? 'max' : null, 'h' + i]);
  const fresh: Row = [board, 'model', null, 'new'];
  const start = snapshot(scores([], others), models);
  const end = snapshot(scores([...rows, fresh]), models);
  assert.deepEqual(newPosts(start, end, new Set()), { rows: [key(fresh)], boards: [], mass: [] });
});

test('reviewed aliases apply only to that board, and changed or ambiguous prior identities do not transfer', () => {
  const alias = 'A display label';
  const unlisted = scores([], [[board, alias, 'max', null]]);
  const start = snapshot(unlisted, catalog);
  const end = snapshot(scores([current]), catalog, { [board]: { [alias]: current[1] } });
  assert.deepEqual(newPosts(start, end, new Set()).rows, []);
  const elsewhere = snapshot(scores([current]), catalog, { other: { [alias]: current[1] } });
  assert.deepEqual(newPosts(start, elsewhere, new Set()).rows, [key(current)]);
  const changed = snapshot(unlisted, catalog, { [board]: { [alias]: 'muse-ember' } });
  assert.deepEqual(newPosts(changed, end, new Set()).rows, [key(current)]);
  const ambiguous = snapshot(unlisted, catalog.map(m => ({ ...m, aliases: [alias] })));
  assert.deepEqual(newPosts(ambiguous, end, new Set()).rows, [key(current)]);
});

const anpi = 'anpi-v3';
const robomme = 'robomme';
const pages = {
  [anpi]: 'https://anpaure.github.io/pretraining-index/v3.html',
  [robomme]: 'https://robomme.github.io/leaderboard.html',
};
const models = [{ id: 'demo', name: 'Demo' }, { id: 'demo-1017', name: 'Demo 1017' }];
function sample(n: number, model = 'demo', provider = 'openrouter', suffix = ''): Row {
  return [anpi, model, provider + (n === 582 ? '' : ' · ' + n + '/582 cloze documents') + suffix, null,
    n === 582 ? 80.8 : 80.9, '2026-04-01', null, null,
    { documents: n, hardDocuments: n - 500, blanks: 5514 - (582 - n) * 10 }, { low: 73, high: 88, open: true }];
}
function robot(name: string): Row {
  return [robomme, name, null, null, 99.37, null, 30, null,
    Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['part' + i, i])), { open: false }];
}
function view(rows: Row[], others: Row[] = [], details: Scores['boards'][string] = {}, catalog = models) {
  const id = (rows[0] ?? others[0])[0];
  const url = pages[id as keyof typeof pages];
  return snapshot({ boards: { [id]: { url, feed: url, ...details } }, rows, others }, catalog);
}
const rawKey = (r: Row) => rowKey(r[0], '~' + r[1], r[2], r[3]);
const posts = (a: ReturnType<typeof view>, b: ReturnType<typeof view>) => newPosts(a, b, new Set()).rows;

test('Procurement Lab added six models without replacing its original nine', () => {
  const id = 'procurement-bench-v1', url = 'https://procurementlab.org/en/models/';
  const feed = url + ' (public HTML tables)';
  const names = ['gemini-3-8-flash', 'claude-opus-5-5', 'gpt-6-luna', 'claude-sonnet-5-5', 'mistral-large-4',
    'claude-haiku-5-5', 'claude-fable-5-2', 'gemini-4-hydrogen', 'gpt-6-2-sol',
    'gpt-6-3-astra', 'mistral-5-flash', 'mistral-5-nano', 'gemini-helium', 'claude-opus-5-6', 'claude-sonnet-5-6'];
  const rows = names.map((model, n): Row => [id, model, null, null, n]);
  const snap = (rows: Row[], link = feed) =>
    snapshot({ boards: { [id]: { url, feed: link } }, rows }, names.map(id => ({ id })));
  const start = snap(rows.slice(0, 9));
  assert.deepEqual(posts(start, snap(rows)), rows.slice(9).map(key));
  for (const changed of [snap(rows, 'other'), snap(rows.slice(1)), snap(rows.concat([rows[9]])),
    snap(rows.slice(0, -1).concat([[id, names[14], 'variant', null, 15]]))]) {
    assert.deepEqual(posts(start, changed), []);
  }
});

test('the two December revisions require exact feeds, complete cohorts and unchanged harnesses', () => {
  const next = 'nextjs-full-app-evals', sle = 'sciences-last-exam';
  const systems = ['claude-fable-5-2', 'claude-haiku-5-5', 'gpt-6-3-astra', 'gpt-6-2-sol',
    'gpt-6-luna', 'gemini-4-neon', 'deepseek-v4-1-flash'];
  const app = (names: string[], setting: string) => [...systems, ...names].map((m): Row =>
    [next, m, setting, m.startsWith('claude-') ? 'Claude Code' : m.startsWith('gpt-') ? 'Codex' : 'Pi', 10]);
  const science = (suffix: string) => ['gpt-6-1-sol', 'claude-opus-5', 'gemini-4-argon', 'deepseek-v4-1-flash',
    'qwen-3-8-max', 'glm-5-3-flash', 'kimi-k3-1-pro', 'minimax-m3', 'mimo-v2-6-pro'].map((m): Row =>
    [sle, m, (/^(gemini|qwen)/.test(m) ? 'default' : 'high') + suffix,
      (/^(gemini|gpt)/.test(m) ? 'Codex' : 'Claude Code') + '; DiscoveryRSI for Hypothesis Discovery', 10]);
  for (const [id, url, suffix, before, after] of [
    [next, 'https://nextjs.org/evals', '.md',
      app(['claude-opus-5-5', 'claude-sonnet-5-5', 'gpt-6-2-astra', 'grok-4-7', 'kimi-k3', 'glm-5-3-flash'], 'Next.js 16.5.1'),
      app(['claude-opus-5-6', 'claude-sonnet-5-6'], 'Next.js 16.5.1 and 16.5.3')],
    [sle, 'https://sciences-last-exam.org/leaderboard', ' (current assets/data.*.js, leaderboard.results.all)',
      science(''), science(' · Dec 22 revision')],
  ] as const) {
    const names = [...new Set([...before, ...after].map(r => r[1]))].map(id => ({ id }));
    const data = (rows: Row[], feed = url + suffix) => snapshot({ boards: { [id]: { url, feed } }, rows }, names);
    const old = data(before), current = data(after);
    assert.deepEqual(posts(old, current), after.map(key));
    assert.deepEqual(posts(current, current), []);
    assert.deepEqual(posts(data(before.slice(1)), current), []);
    assert.deepEqual(posts(old, data(after.slice(1))), []);
    assert.deepEqual(posts(old, data(after, url + '/other')), []);
    for (const column of [1, 2, 3]) {
      const modified = structuredClone(after);
      modified[0][column] = 'other';
      assert.deepEqual(posts(old, data(modified)), []);
      const earlier = structuredClone(before);
      earlier[0][column] = 'other';
      assert.deepEqual(posts(data(earlier), current), []);
    }
  }
});

test('a capitalization change preserves only the same March 11 Unhinged result', () => {
  const id = 'unhinged-erp-benchmark', url = 'https://huggingface.co/spaces/overhead520/Unhinged-ERP-Benchmark';
  const page = { url, feed: url + '/raw/main/index.html' };
  const snap = (others: Row[], facts = page) => snapshot({ boards: { [id]: facts }, rows: [], others }, []);
  const old: Row = [id, 'Qwen-3.5-27b-derestricted', 'non-thinking, IQ4_XS', null, 66, '2026-03-11',
    null, null, { realism: 51, willingness: 63, acceptance: 106, solo: 58, speed: 18.4 }, { open: true, params: 27 }];
  const next: Row = [...old];
  next[1] = 'Qwen-3.5-27b-Derestricted';
  const prior = snap([old]), end = snap([next]);
  assert.deepEqual(posts(prior, end), []);
  const data = ledger([id, '~' + old[1], old[2], null, first]);
  updateLedger(data, prior, end, day);
  assert(data.rows.some(r => r[1] === '~' + next[1] && r[4] === first));
  for (const changed of [snap([next], { ...page, feed: 'other' }), snap([old, next]), snap([next, next])])
    assert(posts(prior, changed).includes(rawKey(next)));
  for (const [index, value] of [[2, 'thinking'], [4, 65], [5, '2026-03-12'], [8, { speed: 18 }]] as const) {
    const changed: Row = [...next];
    changed[index as number] = value;
    assert(posts(prior, snap([changed])).includes(rawKey(changed)));
  }
});

test('MazeBench carries the same run and budget into each edition exactly once', () => {
  const id = 'maze-bench', legacy = 'maze-bench-1-0';
  const page = { url: 'https://mazebench.com/leaderboard/ai', feed: 'https://mazebench.com/data/ai-leaderboards.json' };
  const model = 'muse-spark-1-2';
  const entry = (run: string, total: number): Row => [id, model, 'ASCII · No tools · $2000 · ' + run,
    'Muse Code', 0, '2026-08-05', 15.59, 137469, { gemsAvailable: total }, { run: first, link: page.url + '?run=' + run }];
  const a = entry('old', 75), b = entry('new', 100);
  const left: Row = [...a], right: Row = [...b];
  left[0] = legacy;
  left[2] = 'ASCII · No tools · $2000 · v1.0.2 · old';
  right[2] = 'ASCII · No tools · $2000 · v1.1.77 · new';
  const start = snapshot({ boards: { [id]: page }, rows: [a, b] }, [{ id: model }]);
  const end = (rows: Row[], src = page) => snapshot({ boards: { [id]: src, [legacy]: page }, rows }, [{ id: model }]);
  const state = ledger([id, model, a[2], a[3], first], [id, model, b[2], b[3], first]);
  const next = end([left, right]);
  assert.deepEqual(updateLedger(state, start, next, day), { rows: [], boards: [legacy], mass: [] });
  assert.deepEqual(state.rows.slice(2), [[legacy, model, left[2], left[3], first], [id, model, right[2], right[3], first]]);
  updateLedger(state, start, next, day);
  assert.equal(state.rows.length, 4);
  assert.deepEqual(posts(start, end([left, right], { ...page, feed: 'other' })), [key(right)]);
  assert.deepEqual(posts(start, end([left, right, right])), [key(right)]);
  const unlisted = snapshot({ boards: next.boards, rows: [left], others: [right] }, [{ id: model }]);
  assert.deepEqual(posts(start, unlisted), [rawKey(right)]);
  for (const [i, v] of [[2, right[2].replace('$2000', 'All')], [2, right[2].replace('v1.1', 'v1.0')],
    [3, 'other'], [4, 1], [8, { gemsAvailable: 75 }], [9, { run: day, link: page.url + '?run=new' }]] as const) {
    const changed: Row = [...right];
    changed.splice(i, 1, v);
    assert.deepEqual(posts(start, end([left, changed])), [key(changed)]);
  }
});

test('ZeroBench carries a corrected checkpoint only for the original source, score and cost', () => {
  const id = 'zerobench', url = 'https://zerobench.github.io/';
  const facts = { url, feed: url + ' (static HTML, official leaderboard table, pass@5)' };
  const catalog = [{ id: 'reka-edge-2603', released: '2026-03-11' }, { id: 'qvq-72b-preview', released: '2024-12-25' }];
  const snap = (rows: Row[], others: Row[], src = facts) => snapshot({ boards: { [id]: src }, rows, others }, catalog);
  for (const setting of [null, 'original release evaluation']) {
    const a: Row = [id, 'reka-edge-2603', setting, null, 0, '2026-03-11', 5.302, null, { totalTokens: 530 }, { trials: 5 }];
    const b: Row = [id, 'Reka Edge (2024-02-08 checkpoint)', setting, null, 0, null, 0.00005302, ...a.slice(7)];
    const c: Row = [id, 'QVQ', setting, null, setting ? 4 : 2, null, 0.001736, null, { totalTokens: 4138 }, { trials: 5 }];
    const d: Row = [id, 'qvq-72b-preview', setting, null, c[4], '2024-12-25', ...c.slice(6)];
    const start = snap([a], [c]), end = snap([d], [b]);
    const state = ledger([id, a[1], setting, null, first], [id, '~QVQ', setting, null, first]);
    assert.deepEqual(updateLedger(state, start, end, day).rows, []);
    assert.deepEqual(state.rows.slice(2), [[id, d[1], setting, null, first], [id, '~' + b[1], setting, null, first]]);
    assert.deepEqual(posts(start, snap([d], [b], { ...facts, url: 'other' })), [key(d), rawKey(b)]);
    for (const [i, v] of [[4, 1], [6, 0.05302], [8, { totalTokens: 53 }], [9, { trials: 1 }]] as const) {
      const changed: Row = [...b];
      changed[i] = v;
      assert.deepEqual(posts(start, snap([d], [changed])), [rawKey(changed)]);
    }
  }
});

test('ANPI progress can change the score and count without merging provider, effort or template variants', () => {
  const other = sample(579, 'demo', 'tinker');
  for (const [a, b] of [[sample(580), sample(582)], [sample(571), sample(573)],
    [sample(575, 'demo', 'prime, openrouter_special'), sample(582, 'demo', 'prime, openrouter_special')],
    [sample(578, 'demo', 'openrouter_special', ' · without chat template'), sample(582, 'demo', 'openrouter_special', ' · without chat template')]]) {
    const start = view([other, a]), end = view([b, other]);
    const state = ledger([anpi, a[1], a[2], a[3], first]);
    assert.deepEqual(updateLedger(state, start, end, day).rows, []);
    assert.deepEqual(state.rows.at(-1), [anpi, b[1], b[2], b[3], first]);
    assert.equal(state.rows.length, 2);
    updateLedger(state, start, end, day);
    assert.equal(state.rows.length, 2);
  }
  const start = view([sample(581)]);
  for (const b of [sample(582, 'demo', 'tinker'), sample(582, 'demo', 'prime, openrouter'),
    sample(582, 'demo', 'openrouter', ' · floor estimate'), sample(582, 'demo', 'openrouter', ' · without chat template'),
    sample(582, 'demo-1017'), sample(578)]) assert.deepEqual(posts(start, view([b])), [key(b)]);
});

test('ANPI v3 progress survives only the publisher’s move to the same edition', () => {
  const a = sample(581), b = sample(582);
  const url = 'https://pretraining-index.github.io/v3.html';
  const current = { url, feed: url };
  for (const from of [{}, current]) {
    const state = ledger([anpi, a[1], a[2], a[3], first]);
    const start = view([a], [], from), end = view([b], [], current);
    assert.deepEqual(updateLedger(state, start, end, day).rows, []);
    assert.deepEqual(state.rows.at(-1), [anpi, b[1], b[2], b[3], first]);
    assert.deepEqual(posts(start, view([b], [], { url })), [key(b)]);
    assert.deepEqual(posts(start, view([b], [], { feed: url })), [key(b)]);
    const v2 = 'https://pretraining-index.github.io/v2.html';
    assert.deepEqual(posts(start, view([b], [], { url: v2, feed: v2 })), [key(b)]);
  }
  assert.deepEqual(posts(view([a], [], current), view([b])), [key(b)]);
});

test('ANPI requires the exact feed, a unique predecessor, consistent counts and no changed identifiers', () => {
  const a = sample(580), b = sample(582);
  const start = view([a]), end = view([b]);
  for (const old of [[a, a], [a, sample(579)]]) assert.deepEqual(posts(view(old), end), [key(b)]);
  for (const after of [[b, b], [a, b], [b, sample(581)]]) assert(posts(start, view(after)).includes(key(b)));
  for (const id of ['url', 'feed']) assert.deepEqual(posts(start, view([b], [], { [id]: 'changed' })), [key(b)]);
  for (const [n, value] of [[2, 'openrouter · 581/582 cloze documents'], [3, 'Harness'], [5, '2026-12-01'],
    [8, null], [8, { documents: 582, hardDocuments: 81, blanks: 5514 }],
    [8, { documents: 582, hardDocuments: 82, blanks: 5513 }],
    [9, { source: 'extra', open: true }], [9, { run: day, open: true }],
    [9, { submitter: 'Lab', open: true }], [9, { open: false }]] as const) {
    const changed = [...b] as Row;
    (changed as unknown[])[n] = value;
    assert.deepEqual(posts(start, view([changed])), [key(changed)]);
  }
});

test('ANPI permits one exact unlisted promotion while an unlisted later snapshot remains new', () => {
  const a = sample(580, 'Demo'), b = sample(582), later = sample(582, 'Demo (1214)');
  a[5] = later[5] = null;
  const start = view([], [a]);
  assert.deepEqual(posts(start, view([b], [later])), [rawKey(later)]);
  assert.deepEqual(posts(start, view([sample(582, 'demo-1017')])), [key(sample(582, 'demo-1017'))]);
  for (const name of ['Demo (1017)', 'Demo (snapshot unspecified)', 'Demo 1214', 'Other/Demo']) {
    const raw = sample(580, name);
    raw[5] = null;
    assert.deepEqual(posts(view([], [raw]), view([b])), [key(b)]);
  }
  const conflict = view([], [a], {}, [{ id: 'demo', name: 'Other' }, { id: 'demo-1017', name: 'Demo' }]);
  assert.deepEqual(posts(conflict, view([b])), [key(b)]);
});

test('RoboMME only moves a reviewed author credit when all 20 measurements and remaining fields agree', () => {
  const a = robot('Code-as-Memory (Ryu et al.)'), b = robot('Code-as-Memory');
  const start = view([], [a]), end = view([], [b]);
  assert.deepEqual(posts(start, end), []);
  const state = ledger([robomme, '~' + a[1], null, null, first]);
  updateLedger(state, start, end, day);
  assert.deepEqual(state.rows.at(-1), [robomme, '~' + b[1], null, null, first]);
  const other = robot('Code-as-Memory (Other et al.)');
  for (const alternatives of [[other], [a, other], [a, a], [robot('Code-as-Memory (1017)')]])
    assert.deepEqual(posts(view([], alternatives), end), [rawKey(b)]);
  for (const alternatives of [[b, b], [b, a], [b, other]])
    assert(posts(start, view([], alternatives)).includes(rawKey(b)));
  for (const [n, value] of [[2, 'high'], [3, 'different'], [4, 99], [5, day], [6, 31], [8, null],
    [8, { ...(b[8] as object), part7: 99 }], [9, { open: true }]] as const) {
    const changed = [...b] as Row;
    (changed as unknown[])[n] = value;
    assert.deepEqual(posts(start, view([], [changed])), [rawKey(changed)]);
  }
  const y = robot('SimpleMemVLA (Yin et al.)'), z = robot('SimpleMemVLA');
  const d = structuredClone(y), e = structuredClone(z);
  d[4] = e[4] = 79.83;
  assert.deepEqual(posts(view([], [y, d]), view([], [z, e])), [rawKey(z)]);
});

test('published sources stay outside both transfer and new-post counts', () => {
  const facts = { sources: { paper: { published: '2026-10-01' } } };
  const a = sample(581), b = sample(582);
  const historical = structuredClone(a);
  historical[9] = { source: 'paper', open: true };
  assert.deepEqual(posts(view([historical], [], facts), view([b])), [key(b)]);
  const after = structuredClone(b);
  after[9] = { source: 'paper', open: true };
  const state = ledger([anpi, a[1], a[2], a[3], first]);
  updateLedger(state, view([a]), view([after], [], facts), day);
  assert.equal(state.rows.length, 1);
  assert.deepEqual(posts(view([a, historical], [], facts), view([b])), []);
});

test('backfill skips only a verified reversal to the immediate parent rows after a branch interleaves', () => {
  const a = sample(580), b = sample(582);
  const start = view([a]), end = view([b]);
  const data = ledger();
  updateLedger(data, start, end, day);
  assert.deepEqual(updateLedger(data, end, start, day, start.annotated).rows, []);
  updateLedger(data, start, end, day);
  assert.deepEqual(data.rows, []);
  assert.deepEqual(updateLedger(ledger(), end, start, day).rows, [key(a)]);
  assert.deepEqual(updateLedger(ledger(), end, start, day, view([sample(579)]).annotated).rows, [key(a)]);
});

test('identifying a web service preserves history only for the exact source and unchanged measurements', () => {
  const id = 'mossbench', model = 'claude-3-opus';
  const feed = 'https://raw.githubusercontent.com/xirui-li/MOSSBench/HEAD/README.md';
  const previous: Row = [id, model, 'Web version', null, 70.67, '2024-02-29', null, null, { rank: 1 }, { run: '2024-06-22' }];
  const next: Row = [...previous];
  next[3] = 'Claude.ai';
  const snap = (rows: Row[], url = feed) => snapshot({ boards: { [id]: { url, feed } }, rows }, [{ id: model }]);
  const a = snap([previous]), b = snap([next]);
  const history = ledger([id, model, 'Web version', null, first]);
  assert.deepEqual(updateLedger(history, a, b, day).rows, []);
  assert.deepEqual(history.rows[1], [id, model, 'Web version', 'Claude.ai', first]);
  assert.deepEqual(updateLedger(ledger(), b, a, day, a.annotated).rows, []);
  for (const altered of [snap([next], 'other'), snap([previous, next]), snap([next, next])]) {
    assert.deepEqual(newPosts(a, altered, new Set()).rows, [key(next)]);
  }
  for (const [column, value] of [[4, 71], [8, { rank: 2 }], [9, { run: '2024-06-23' }]] as const) {
    const changed: Row = [...next];
    changed[column] = value;
    assert.deepEqual(newPosts(a, snap([changed]), new Set()).rows, [key(next)]);
  }
});

test('AgriEval keeps the dates of four undated API results when pinning revision 1', () => {
  const id = 'agrieval-harbin', original = 'https://arxiv.org/html/2507.21773';
  const pinned = { url: 'https://arxiv.org/abs/2507.21773v1', feed: original + 'v1' };
  for (const [model, name, released, setting, score] of [
    ['gemini-2-0-flash-feb-2025', 'Gemini 2.0 Flash', '2025-02-05', 'Zero-shot', 55.33],
    ['qwen-plus-apr-2025', 'Qwen-Plus', '2025-04-28', 'Zero-shot', 63.21],
    ['qwen-turbo', 'Qwen-Turbo', '2024-11-01', 'Zero-shot', 55.76],
    ['qwen-turbo', 'Qwen-Turbo', '2024-11-01', 'Few-shot', 56.31],
  ] as const) {
    const metrics = Object.fromEntries(Array.from({ length: setting === 'Zero-shot' ? 22 : 18 }, (_, i) => ['m' + i, i]));
    const models = [{ id: model, released }];
    const old: Row = [id, model, setting, null, score, released, null, null, metrics];
    const next: Row = [id, name + ' (snapshot unspecified)', setting, null, score, null, null, null, metrics];
    const prior = snapshot({ boards: { [id]: { url: original, feed: original } }, rows: [old] }, models);
    const snap = (r: Row, source = pinned) => snapshot({ boards: { [id]: source }, rows: [], others: [r] }, models);
    const history = ledger([id, model, setting, null, first]);
    assert.deepEqual(updateLedger(history, prior, snap(next), day).rows, []);
    assert.deepEqual(history.rows[1], [id, '~' + next[1], setting, null, first]);
    const expected = [rowKey(id, '~' + next[1], setting, null)];
    assert.deepEqual(newPosts(prior, snap(next, { ...pinned, feed: original + 'v2' }), new Set()).rows, expected);
    for (const [column, value] of [[4, score + 1], [5, day], [8, { ...metrics, m0: 99 }], [9, { run: day }]] as const) {
      const changed: Row = [...next];
      changed[column] = value;
      assert.deepEqual(newPosts(prior, snap(changed), new Set()).rows, expected);
    }
  }
});

test('Proof News carries a zero into the named ChatGPT row without recording a new post', () => {
  const id = 'proof-news-election-myths', model = 'gpt-4-jun-2023';
  const feed = 'https://raw.githubusercontent.com/ProofNews/aidp/main/data/Chatbots_Election_Misinfo.csv';
  const boards = { [id]: { url: 'article', feed } };
  const rows: Row[] = [[id, model, null, null, 0, '2023-06-13', null, null, { refusal: 0 }, { trials: 5 }]];
  const others: Row[] = [[id, 'ChatGPT Web', 'Free service (source label GPT 4)', null, 0, null, ...rows[0].slice(6)]];
  const a = snapshot({ boards, rows }, [{ id: model }]);
  const b = snapshot({ boards, rows: [], others }, [{ id: model }]);
  const history = ledger([id, model, null, null, first]);
  assert.deepEqual(updateLedger(history, a, b, day).rows, []);
  assert.deepEqual(history.rows[1], [id, '~ChatGPT Web', others[0][2], null, first]);
});

test('a moved self-hosted Epoch result keeps the run date and task version', () => {
  const id = 'chess-puzzles', model = 'gemma-4-31b-it', setting = 'task version 2.1.0';
  const boards = { [id]: { url: 'epoch', feed: 'https://epoch.ai/data/benchmarks.csv (Chess Puzzles)' } };
  const named = '~gemma-4-31B-it-self-hosted';
  const old: Row = [id, named.slice(1), setting, 'Epoch', 7, '2026-12-10', null, null, null, { open: true }];
  const row: Row = [id, model, 'self-hosted, ' + setting, 'Epoch', 7, '2026-04-02', null, null, null, { open: true, run: old[5] }];
  const a = snapshot({ boards, rows: [], others: [old] }, [{ id: model }]);
  const snap = (r: Row) => snapshot({ boards, rows: [r] }, [{ id: model }]);
  const history = ledger([id, named, setting, 'Epoch', first]);
  assert.deepEqual(updateLedger(history, a, snap(row), day).rows, []);
  assert.deepEqual(history.rows[1], [id, model, row[2], 'Epoch', first]);
  const version: Row = [...row], date: Row = [...row];
  version[2] = 'self-hosted, task version 2.2.0';
  date[9] = { open: true, run: '2026-12-11' };
  for (const changed of [version, date]) {
    assert.deepEqual(newPosts(a, snap(changed), new Set()).rows, [key(changed)]);
  }
});

test('WebBench product and agent annotations keep dated measurements on the same source', () => {
  const id = 'webbench-halluminate', feed = 'https://webbench.ai/assets/index-BZfRa_LN.js';
  const boards = { [id]: { url: feed, feed } };
  const model = 'openai-cua', assist = 'Human-in-the-loop';
  const sample: Row = [id, model, assist, null, 76.47, '2025-01-23', null, null,
    { read: 79.02, write: 70.71 }, { run: '2025-05-11' }];
  const other: Row = [id, 'Skyvern 2.0', 'Autonomous', null, 64.4, '2025-05-30'];
  const changed: Row = [...sample], named: Row = [...other];
  changed[3] = 'OpenAI Operator';
  named[3] = 'Skyvern';
  const snap = (r: Row, o: Row) => snapshot({ boards, rows: [r], others: [o] }, [{ id: model }]);
  const start = snap(sample, other), end = snap(changed, named);
  const history = ledger([id, model, assist, null, first]);
  assert.deepEqual(updateLedger(history, start, end, day).rows, []);
  assert.deepEqual(history.rows[1], [id, model, assist, 'OpenAI Operator', first]);
  for (const [column, value] of [[4, 76], [8, { read: 79, write: 70.71 }], [9, { run: '2025-05-12' }]] as const) {
    const next: Row = [...changed];
    next[column] = value;
    assert.deepEqual(newPosts(start, snap(next, named), new Set()).rows, [key(changed)]);
  }
});

test('a blend keeps the same participants in order when its primary model resolves', () => {
  const id = 'rsigames-playbench', setting = 'Frozen rules · Gemini 4 Hydrogen plays';
  const player = 'gemini-4-hydrogen', learner = 'minimax-m4';
  const models = [{ id: learner, name: 'MiniMax M4', released: '2026-12-03' }, { id: player, name: 'Gemini 4 Hydrogen' }, { id: 'other', name: 'Other' }];
  const details = { models: [learner, player], trials: 3 };
  const a: Row = [id, 'MiniMax M4', setting, null, 18.62, null, null, null, { difference: 12.27 },
    { ...details, models: ['~MiniMax M4', player] }];
  const b: Row = [id, learner, setting, null, 18.62, '2026-12-03', null, null, { difference: 12.27 }, details];
  const src = { url: 'https://arxiv.org/html/2612.17023#S7.T9', feed: 'https://arxiv.org/html/2612.17023' };
  const start = view([], [a], src, models);
  const end = view([b], [], src, models);
  const state = ledger([id, '~MiniMax M4', setting, null, first]);
  assert.deepEqual(updateLedger(state, start, end, day).rows, []);
  assert.deepEqual(state.rows.at(-1), [id, learner, setting, null, first]);
  updateLedger(state, start, end, '2026-12-16');
  assert.equal(state.rows.length, 2);
  const empty = ledger();
  updateLedger(empty, start, end, day);
  assert.deepEqual(empty, ledger());

  const changed = (i: number, value: unknown): Row => {
    const row = structuredClone(b);
    row[i] = value;
    return row;
  };
  const dated = structuredClone(a);
  dated[5] = first;
  const withRun = view([], [dated], src, models);
  assert.deepEqual(posts(withRun, view([changed(9, { ...details, run: first })], [], src, models)), []);
  assert.deepEqual(posts(withRun, end), [key(b)]);
  const variants = [
    changed(2, 'different setting'), changed(3, 'another harness'), changed(4, 18.63), changed(5, first),
    changed(6, 0.1), changed(7, 100), changed(8, { difference: 12 }),
    changed(9, { ...details, trials: 4 }), changed(9, { ...details, run: first }),
    ...[[player, learner], [learner, 'other'], [learner, learner], [learner, player, 'other'],
      ['~MiniMax M4', player], [learner]].map(models => changed(9, { ...details, models })),
  ];
  for (const row of variants) assert.deepEqual(posts(start, view([row], [], src, models)), [key(row)]);
  for (const facts of [{ ...src, url: 'another' }, { ...src, feed: 'another' }])
    assert.deepEqual(posts(start, view([b], [], facts, models)), [key(b)]);
  const ambiguous = [...models, { id: 'duplicate', name: 'MiniMax M4' }];
  assert.deepEqual(posts(start, view([b], [], src, ambiguous)), [key(b)]);
  assert.deepEqual(posts(view([], [a, a], src, models), end), [key(b)]);
  assert.deepEqual(posts(start, view([b, b], [], src, models)), [key(b)]);
});

test('a stored participant rematch preserves order and requires distinct catalog members', () => {
  const ids = new Set(['learner', 'player']);
  const rematch = (list: string[]) => rematchedParticipants(list, 'Learner', 'learner', ids);
  assert.deepEqual(rematch(['~Learner', 'player']), ['learner', 'player']);
  assert.deepEqual(rematch(['player', '~Learner']), ['player', 'learner']);
  for (const list of [['~Learner'], ['~Learner', 'learner'], ['~Learner', '~Learner'],
    ['~Learner', '~Player'], ['~Learner', 'unknown'], ['~Learner preview', 'player']])
    assert.equal(rematch(list), undefined);
});

test('Decision Index dates follow only the unchanged NVIDIA NVFP4 release on each feed', () => {
  const name = 'Nemotron-3.5-Decision-8B', model = 'nemotron-3-5-decision-8b';
  for (const [id, field, score] of [['decision-index', 'balanced_skill', 56.53], ['decision-index-v0-3', 'public_skill', 70.61]] as const) {
    const feed = 'https://huggingface.co/spaces/multimodalart/jev-decision-index/resolve/main/data/index.json (scores.' + field + ')';
    const boards = { [id]: { url: 'index', feed } };
    const row: Row = [id, name, null, null, score, null, null, null, { latency: 0.0183 }, { params: 8.49 }];
    const start = snapshot({ boards, rows: [], others: [row] }, []);
    const check = (setting: string, value = Number(score), url = 'index') => {
      const next: Row = [id, model, setting, null, value, '2026-12-15', ...row.slice(6)];
      const end = snapshot({ boards: { [id]: { url, feed } }, rows: [next] }, [{ id: model }]);
      const history = ledger([id, '~' + name, null, null, '2026-12-16']);
      updateLedger(history, start, end, '2026-12-17');
      return history.rows.slice(1);
    };
    assert.deepEqual(check('NVFP4'), [[id, model, 'NVFP4', null, '2026-12-16']]);
    assert.deepEqual(check('BF16'), []);
    assert.deepEqual(check('NVFP4', score + 1), []);
    assert.deepEqual(check('NVFP4', score, 'other'), []);
  }
});

const flash = 'deepseek-v4-1-flash', october = 'deepseek-v4-1-flash-1017', december = 'deepseek-v4-1-flash-1214';
const checkpoints = [{ id: flash, released: '2026-09-09' }, { id: october, released: '2026-10-17' },
  { id: december, released: '2026-12-14' }];

test('DeepFinance leaves every chart run undated, including additions after launch', async t => {
  const html = Array.from({ length: 15 }, (_, i) =>
    '<g aria-label="DeepSeek ' + i + ' (max), DeepSeek: 27.3% mean rubric score, 95% CI 23.6 to 31.3, $0.13 per task"></g>').join('');
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  const runs = await deepfinance.fetch();
  assert.equal(runs.length, 15);
  assert.ok(runs.every(r => r.date === undefined && r.score === 27.3 && r.cost === 0.13));
});

test('only the exact October DeepFinance result can shed the old chart date during a rename', () => {
  const id = 'deepfinance', harness = 'OpenCode 1.19.3';
  const facts = { url: deepfinance.url, feed: deepfinance.feed };
  const snap = (rows: Row[], src = facts, models = checkpoints) => snapshot({ boards: { [id]: src }, rows }, models);
  const metrics = { ciLow: 23.6, ciHigh: 31.3, totalTokens: 3930000 };
  const a: Row = [id, flash, 'max', harness, 27.3, '2026-09-09', 0.13, null, metrics, { run: '2026-11-05' }];
  const b: Row = [id, october, 'max', harness, 27.3, '2026-10-17', 0.13, null, metrics];
  const c: Row = [id, december, 'max', harness, 34.9, '2026-12-14', 0.24, null, { ciLow: 31.3, ciHigh: 38.9, totalTokens: 5470000 }];
  const start = snap([a]), end = snap([b, c]);
  const state = ledger([id, flash, 'max', harness, first]);
  assert.deepEqual(updateLedger(state, start, end, day).rows, [key(c)]);
  assert.deepEqual(state.rows, [[id, flash, 'max', harness, first], [id, october, 'max', harness, first],
    [id, december, 'max', harness, day]]);
  const empty = ledger();
  updateLedger(empty, start, snap([b]), day);
  assert.deepEqual(empty, ledger());
  for (const src of [{ ...facts, url: 'different' }, { ...facts, feed: 'different' }]) {
    assert.deepEqual(posts(snap([a], src), snap([b], src)), [key(b)]);
    assert.deepEqual(posts(start, snap([b], src)), [key(b)]);
  }
  for (const info of [undefined, { run: first }, { run: '2026-11-05', submitter: 'Other' }]) {
    const prior: Row = [...a];
    prior[9] = info;
    assert.deepEqual(posts(snap([prior]), snap([b])), [key(b)]);
  }
  const changes: [number, unknown][] = [[1, december], [2, 'high'], [3, 'Other'], [4, 27], [5, day], [6, 0.14], [7, 3],
    [8, { ...metrics, totalTokens: 3930001 }], [9, { run: first }], [9, { run: '2026-11-05' }]];
  for (const [i, value] of changes) {
    const next: Row = [...b];
    next[i] = value;
    assert.deepEqual(posts(start, snap([next])), [key(next)]);
  }
  assert.deepEqual(posts(snap([a, a]), snap([b])), [key(b)]);
  assert.deepEqual(posts(start, snap([a, b])), [key(b)]);
  assert.deepEqual(posts(start, snap([b, b])), [key(b)]);
  assert.deepEqual(posts(start, snap([b], facts, [{ id: october, released: day }])), [key(b)]);
});

test('Miðeind keeps the dated October checkpoint separate from later Flash runs for each setting', () => {
  const facts = { url: 'https://mideind-icelandic-llm-leaderboard.static.hf.space/',
    feed: 'https://huggingface.co/spaces/mideind/icelandic-llm-leaderboard/raw/main/leaderboard.json' };
  const info = { link: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017', run: '2026-10-19' };
  for (const id of ['icelandic-llm-leaderboard-v2', 'icelandic-wikiqa',
    ...['case-government', 'gec', 'generative-quality', 'idioms', 'popular-culture', 'terminology'].map(part => 'mideind-icelandic-' + part)]) {
    const snap = (rows: Row[]) => snapshot({ boards: { [id]: facts }, rows }, checkpoints);
    for (const effort of ['off', 'on']) {
      const a: Row = [id, flash, effort, null, 48.43, '2026-09-09', null, null, { completion: 34.661 }, info];
      const b: Row = [...a];
      b[1] = october;
      b[5] = '2026-10-17';
      const start = snap([a]);
      assert.deepEqual(posts(start, snap([b])), []);
      for (const details of [{ ...info, run: day }, { ...info, link: 'other' }]) {
        const changed: Row = [...b];
        changed[9] = details;
        assert.deepEqual(posts(start, snap([changed])), [key(b)]);
      }
      b[1] = december;
      b[5] = '2026-12-14';
      assert.deepEqual(posts(start, snap([b])), [key(b)]);
    }
  }
});

test('RoboDojo carries the RPent team date only for its unchanged HarnessVLA submission', () => {
  const id = 'robodojo', src = { url: 'https://robodojo-benchmark.com/leaderboard',
    feed: 'https://robodojo-benchmark.com/data/leaderboard.generated.json (sim, average score)' };
  const metrics = Object.fromEntries(Array.from({ length: 15 }, (_, i) => ['metric' + i, i]));
  const a: Row = [id, 'HarnessVLA', null, null, 76.85, null, null, null, metrics, { submitter: 'RPent Team' }];
  const b: Row = [...a];
  b[1] = 'RPent-HarnessVLA';
  const start = view([], [a], src);
  const state = ledger([id, '~HarnessVLA', null, null, first]);
  assert.deepEqual(updateLedger(state, start, view([], [b], src), day).rows, []);
  assert.deepEqual(state.rows.at(-1), [id, '~RPent-HarnessVLA', null, null, first]);
  for (const [i, v] of [[4, 77], [5, day], [8, { ...metrics, metric1: 90 }], [9, { submitter: 'Other' }]] as const) {
    const other: Row = [...b];
    other[i] = v;
    assert.deepEqual(posts(start, view([], [other], src)), [rawKey(b)]);
  }
});

test('October Flash name corrections preserve only the two reviewed results and settings', () => {
  const url = 'https://eval.raycaster.ai/benchmarks/biopharma-bench/';
  const cases: [{ url: string; feed: string }, Row][] = [
    [{ url: 'https://thinking-space.github.io/AutoRLBench/#leaderboard',
      feed: 'https://raw.githubusercontent.com/Thinking-Space/AutoRLBench/main/page/trace-data.js' },
    ['autorlbench', flash, null, 'DeepSeek Harness', 25, '2026-09-09', null, null, { issue: 26.7, solution: 21.4 }]],
    [{ url, feed: url }, ['biopharma-bench', flash, 'V0.2; high 81 / 81 tasks; 81 tasks', 'Pi', 48.1, '2026-09-09',
      0.27, null, { cost: 0.27, steps: 48.6 }, { low: 43.8, high: 52.4 }]],
  ];
  for (const [src, a] of cases) {
    const snap = (rows: Row[], source = src) => snapshot({ boards: { [a[0]]: source }, rows }, checkpoints);
    const b: Row = [...a];
    b[1] = october;
    b[5] = '2026-10-17';
    const h = ledger([a[0], a[1], a[2], a[3], first]);
    assert.deepEqual(updateLedger(h, snap([a]), snap([b]), day).rows, []);
    assert.deepEqual(h.rows[1], [b[0], b[1], b[2], b[3], first]);
    assert.deepEqual(posts(snap([a]), snap([a, b])), [key(b)]);
    assert.deepEqual(posts(snap([a]), snap([b, b])), [key(b)]);
    assert.deepEqual(posts(snap([a]), snap([b], { ...src, url: 'other' })), [key(b)]);
    for (const change of [{ 2: 'other' }, { 3: 'other' }, { 4: 22 }, { 6: 0.2 }, { 8: {} }, { 9: { run: day } }]) {
      const r: Row = Object.assign([...b] as Row, change);
      assert.deepEqual(posts(snap([a]), snap([r])), [key(r)]);
    }
  }
});

test('a Kaggle deletion marker on Feedback Prize is not a new result or a team alias', () => {
  const id = 'feedback-prize-english-language-learning';
  const facts = { url: 'https://www.kaggle.com/competitions/' + id + '/leaderboard',
    feed: 'https://www.kaggle.com/api/i/competitions.LeaderboardService/GetLeaderboard' };
  const snap = (others: Row[], src = facts) => snapshot({ boards: { [id]: src }, rows: [], others }, []);
  const a: Row = [id, 'Example team', null, null, 0.5, null];
  const b: Row = [id, '[Deleted] 00000000-0000-0000-0000-000000000000', null, null, 0.5, null];
  const state = ledger([id, '~Example team', null, null, first]);
  assert.deepEqual(updateLedger(state, snap([a]), snap([b]), day).rows, []);
  assert.equal(state.rows.length, 1);
  assert.equal(posts(snap([a]), snap([b], { ...facts, feed: 'other' })).length, 1);
  assert.equal(posts(snap([a]), snap([[id, '[Deleted] team', null, null, 0.5, null]])).length, 1);
});

const molmo = 'molmospaces';
const ai2 = { url: 'https://molmospaces.allen.ai/leaderboard/ms', feed: 'https://molmospaces.allen.ai/benchmark/data/index.json' };
const policies = (others: Row[], page = ai2) => snapshot({ boards: { [molmo]: page }, rows: [], others }, []);

test('MolmoSpaces keeps the original date for the same policy and VLM only', () => {
  const vlm = 'VLM Gemini-ER · Using MolmoSpaces data';
  const a: Row = [molmo, 'Veriskill + Gemini-ER', null, null, 76.57, null, null, null, { ms_pick: 85.5 }, { submitter: 'Anonymous' }];
  const b: Row = [molmo, 'Veriskill (Gemini)', vlm, null, ...a.slice(4)];
  const seen: Ledger['rows'][number] = [molmo, '~' + a[1], null, null, first];
  const data = ledger(seen);
  const unchanged = policies([a]);
  const current = policies([b]);
  assert.deepEqual(updateLedger(data, unchanged, current, day).rows, []);
  assert.deepEqual(data.rows, [seen, [molmo, '~' + b[1], vlm, null, first]]);
  assert.deepEqual(updateLedger(data, unchanged, current, day).rows, []);
  assert.equal(data.rows.length, 2);
  assert.equal(updateLedger(ledger(), unchanged, current, day).rows.length, 0);
  for (const [i, v] of [[2, 'VLM Gemini-ER'], [4, 76.56], [5, first], [8, { ms_pick: 85.4 }], [9, {}]] as const) {
    const changed: Row = [...b];
    changed.splice(i, 1, v);
    assert.equal(newPosts(unchanged, policies([changed]), new Set()).rows.length, 1);
  }
  for (const prev of [policies([a, a]), policies([a], { ...ai2, url: 'https://example.org' })]) {
    assert.equal(newPosts(prev, current, new Set()).rows.length, 1);
  }
});

test('grouping the three CAP tasks adds no dated result while a genuinely new policy does', () => {
  const run = ['2026-02-20', null, null];
  const info = { submitter: 'NYU & Berkeley', link: 'https://cap-policy.github.io/', open: true };
  const tasks: Row[] = [['close', 20.96, 83.83], ['pick', 13.85, 55.4], ['open', 10.48, 41.9]].map(
    ([id, score, rate]) => [molmo, 'CAP<sub>' + id + '</sub> + Gemini-ER', null, null,
      score, ...run, { ['ms_' + id]: rate, taskTypesReported: 1 }, info]);
  const combined: Row = [molmo, 'CAP', 'VLM Gemini-ER', null, 45.28, ...run,
    { ms_pick: 55.4, ms_open: 41.9, ms_close: 83.83, taskTypesReported: 3 }, info];
  const addition: Row = [molmo, 'Anima 0.5', 'VLM GPT-6.3-Astra', null, 91.31, null];
  const data = ledger([molmo, '~' + tasks[0][1], null, null, first]);
  const prev = policies(tasks);
  const cur = policies([combined, addition]);
  const found = updateLedger(data, prev, cur, day);
  assert.deepEqual(found.rows, [rowKey(molmo, '~Anima 0.5', addition[2], null)]);
  assert.equal(data.rows.length, 2);
  assert.deepEqual(updateLedger(data, prev, cur, day).rows, []);
  for (const older of [tasks.slice(1), [...tasks, tasks[0]]]) {
    assert.equal(newPosts(policies(older), policies([combined]), new Set()).rows.length, 1);
  }
  const changed: Row = [...combined];
  changed[4] = 45.27;
  assert.equal(newPosts(prev, policies([changed]), new Set()).rows.length, 1);
});

test('the DUMB paper-to-live change only skips the four archived November 2023 results', () => {
  const id = 'dutch-model-benchmark';
  const pdf = 'https://aclanthology.org/2023.emnlp-main.447.pdf';
  const feed = 'https://raw.githubusercontent.com/wietsedv/dumbench/main/src/table.json';
  const state = (src: string, others: Row[]) => snapshot({ boards: { [id]: { feed: src } }, rows: [], others }, []);
  const archived: Row[] = [
    [id, 'RobBERT 2023 base', null, null, 4.5, null], [id, 'RobBERT 2023 large', null, null, 18.6, null],
    [id, 'Tik-to-Tok base', null, null, 5.7, null], [id, 'Tik-to-Tok large', null, null, 12.3, null],
  ];
  const regular: Row[] = [[id, 'More models', null, null, 18.6], [id, 'Tik-to-Tok base', 'rerun', null, 5.7]];
  const posts = (src: string, rows: Row[], dest = feed) => newPosts(state(src, []), state(dest, rows), new Set()).rows;
  assert.deepEqual(posts(pdf, [...archived, ...regular]), regular.map(r => rowKey(id, '~' + r[1], r[2], r[3])));
  assert.equal(posts(feed, archived).length, 4);
  assert.equal(posts(pdf, archived, feed + '?changed').length, 4);
  assert.equal(posts(pdf, [[id, 'Tik-to-Tok base', null, null, 6.7, null]]).length, 1);
  assert.equal(posts(pdf, [[id, 'Tik-to-Tok base', null, null, 5.7, day]]).length, 1);
});

test('Plotly attributes the existing 39/43 to Hy4 flash without making it a new run', () => {
  const id = 'dataanalyticsbench-plotly';
  const url = 'https://plotly.com/blog/introducing-dataanalyticsbench/';
  const feed = url + ' (server-rendered results table)';
  const preview = { id: 'tencent-hy4-preview', released: '2026-08-28' }, flash = { id: 'tencent-hy4-flash', released: '2026-11-15' };
  const models = [preview, flash];
  const metrics = { accuracyPercent: 90.698, costPerRun: 0.13, tokensExam: 15200000, medianSeconds: 29, meanSeconds: 44, totalMinutes: 33 };
  const from: Row = [id, preview.id, null, null, 39, preview.released, 0.13, null, metrics, { run: '2026-11-16' }];
  const to: Row = [id, flash.id, null, null, 39, flash.released, 0.13, null, { ...metrics, medianQuestionCost: 0.002 },
    { reportedRelease: '2026-11-16', open: true }];
  const snap = (rows: Row[], where = feed) => snapshot({ boards: { [id]: { url, feed: where } }, rows }, models);
  const start = snap([from]), end = snap([to]);
  assert.deepEqual(newPosts(start, end, new Set()).rows, []);
  const record = ledger([id, preview.id, null, null, first]);
  updateLedger(record, start, end, day);
  assert.deepEqual(record.rows.at(-1), [id, flash.id, null, null, first]);
  for (const [index, value] of [[4, 38], [6, 0.12], [8, metrics], [9, { reportedRelease: '2026-11-17', open: true }]] as const) {
    const other: Row = [...to];
    other[index] = value;
    assert.deepEqual(newPosts(start, snap([other]), new Set()).rows, [key(to)]);
  }
  for (const next of [snap([to], 'https://example.org'), snap([from, to])])
    assert.deepEqual(newPosts(start, next, new Set()).rows, [key(to)]);
});

test('a named result keeps its board-reported model release when the model joins the catalog', () => {
  const info = { reportedRelease: first };
  const start = snapshot(scores([], [[old[0], old[1], old[2], old[3], old[4], first, null, null, null, info]]), catalog);
  const end = snapshot(scores([[...current, null, null, null, info]]), catalog);
  const data = ledger([...prior]);
  updateLedger(data, start, end, day);
  assert.deepEqual(data.rows.at(-1), [board, current[1], 'max', null, first]);
});

test('FirmMem carries the old Flash date only for the confirmed October result', () => {
  const id = 'firmmem-bench', url = 'https://endex.ai/research/firmmem-bench';
  const src = { url, feed: url };
  const view = (rows: Row[], others: Row[], facts = src) => snapshot({ boards: { [id]: facts }, rows, others }, checkpoints);
  const old: Row = [id, 'DeepSeek V4.1 Flash (snapshot unspecified)', 'default', null, 72.7, '2026-11-29', 0.58,
    null, { precision: 91.1, recall: 61.7, pareto: 1 }, { open: true }];
  const revised: Row = [id, october, 'default', null, 72.7, '2026-10-17', 0.58,
    null, { precision: 91.1, recall: 61.7, pareto: 0 }, { open: true, run: '2026-11-29' }];
  const later: Row = [id, december, 'default', null, 76.4, '2026-12-14', 0.14,
    null, { precision: 88.9, recall: 68, pareto: 0 }, { open: true }];
  const before = view([], [old]), after = view([revised, later], []);
  const state = ledger([id, '~' + old[1], 'default', null, first]);
  assert.deepEqual(updateLedger(state, before, after, day).rows, [key(later)]);
  assert.deepEqual(state.rows.slice(1), [[id, october, 'default', null, first], [id, december, 'default', null, day]]);
  assert.deepEqual(updateLedger(state, before, after, day).rows, []);
  assert.deepEqual(posts(before, view([revised], [old])), [key(revised)]);
  assert.deepEqual(posts(before, view([revised], [], { ...src, feed: url + '/archive' })), [key(revised)]);
  assert.deepEqual(posts(view([], [old, old]), view([revised], [])), [key(revised)]);
  for (const change of [{ 2: 'high' }, { 4: 72.8 }, { 6: 0.6 }, { 8: {} }, { 9: { open: true, run: day } }]) {
    const row: Row = Object.assign([...revised] as Row, change);
    assert.deepEqual(posts(before, view([row], [])), [key(row)]);
  }
});

test('RoboMME reuses only the joint GPS-VLA date after separating both duplicate checkpoint pairs', () => {
  const names = ['counting', 'BinFill', 'PickXtimes', 'SwingXtimes', 'StopCube',
    'permanence', 'VideoUnmask', 'VideoUnmaskSwap', 'ButtonUnmask', 'ButtonUnmaskSwap',
    'reference', 'PickHighlight', 'VideoRepick', 'VideoPlaceButton', 'VideoPlaceOrder',
    'imitation', 'MoveCube', 'InsertPeg', 'PatternLock', 'RouteStick'];
  function policy(label: string, score: number, values: number[]): Row {
    return [robomme, label, null, null, score, null, null, null,
      Object.fromEntries(names.map((name, i) => [name, values[i]])), { open: true, params: label === 'GPS-VLA' ? 3.45 : 5.71 }];
  }
  const gps = policy('GPS-VLA', 77.71, [85.33, 78.67, 99.33, 94.67, 68.67, 92, 96, 88.67, 95.33, 88,
    81.67, 77.33, 81.33, 82.67, 85.33, 51.83, 83.33, 14, 60, 50]);
  const extra = policy('GPS-VLA', 85.96, [90.17, 76.67, 100, 96.67, 87.33, 94.67, 98.67, 94, 96, 90,
    80.83, 74, 83.33, 84, 82, 78.17, 80, 53.33, 85.33, 94]);
  const one = policy('SimpleMemVLA', 79.83, [87.5, 69.33, 99.33, 96, 85.33, 67.33, 98.67, 36, 95.33, 39.33,
    79.67, 93.33, 50, 85.33, 90, 84.83, 92.67, 50.67, 98, 98]);
  const two = policy('SimpleMemVLA', 87.8, [89.5, 71.2, 98.4, 98.6, 89.8, 95.65, 99.8, 90.6, 97.4, 94.8,
    82.2, 91.6, 63, 86, 88.2, 83.85, 95, 48, 94.4, 98]);
  const gpsId = 'gps-vla-1x', released = '2026-12-11', observed = '2026-12-16', now = '2026-12-21';
  const snap = (rows: Row[], others: Row[], feed = pages.robomme) => snapshot({
    boards: { robomme: { url: pages.robomme, feed } }, rows, others,
  }, [{ id: gpsId, name: 'GPS-VLA (1×)', released }]);
  const matched = gps.with(1, gpsId).with(5, released) as Row;
  const a = one.with(1, 'SimpleMemVLA (1×)') as Row, b = two.with(1, 'SimpleMemVLA (2×)') as Row;
  const start = snap([], [extra, two, gps, one]), end = snap([matched], [a, b]);
  const state = ledger([robomme, '~GPS-VLA', null, null, observed], [robomme, '~SimpleMemVLA', null, null, day]);
  assert.deepEqual(updateLedger(state, start, end, now).rows, []);
  assert.equal(state.rows.length, 3);
  assert.deepEqual(state.rows.at(-1), [robomme, gpsId, null, null, observed]);
  updateLedger(state, start, end, now);
  assert.equal(state.rows.length, 3);
  const wrong = ledger([robomme, '~GPS-VLA', null, null, day]);
  updateLedger(wrong, start, end, now);
  assert.equal(wrong.rows.length, 1);
  const changed = structuredClone(extra);
  (changed[8] as Record<string, number>).StopCube = 0;
  for (const prior of [snap([], [gps, changed]), snap([], [gps, gps]), snap([], [gps, extra, extra]),
    snap([], [extra, gps], 'https://example.org/results')]) assert(posts(prior, end).includes(key(matched)));
  assert(posts(start, snap([matched], [a])).includes(rawKey(a)));
  assert(posts(start, snap([matched], [a, b, b])).includes(rawKey(b)));
});

test('OpenPhysics keeps the November 16 Flash run when OpenRSI adds the 1017 checkpoint', () => {
  const id = 'openphysics-bench', page = 'https://openrsi.foundation/openrsi-physics/';
  const a = { id: 'deepseek-v4-1-flash', released: '2026-09-09' };
  const b = { id: 'deepseek-v4-1-flash-1017', released: '2026-10-17' };
  const metrics = { fullRuns: 50, runningRuns: 0, lite: 23.11, nL2: 30, nL3: 11, nL4: 4,
    quantum: 19.87, condensed: 26.67, geometry: 13.04, classical: 25.73, fluids: 15.58, atomic: 12.11 };
  const info = { run: '2026-11-16', low: 15.9, high: 26.4 };
  const old: Row = [id, a.id, 'max', 'Codex CLI', 20.73, a.released, 1.84, null, metrics, info];
  const next: Row = [id, b.id, 'max', 'Codex CLI', 20.73, b.released, 1.84, null, metrics, info];
  const snap = (rows: Row[], url = page + '#leaderboard') =>
    snapshot({ boards: { [id]: { url, feed: page + 'data/site.json' } }, rows }, [a, b]);
  const before = snap([old]);
  const added = (rows: Row[], url?: string) => newPosts(before, snap(rows, url), new Set()).rows;
  assert.deepEqual(added([next]), []);
  assert.deepEqual(added([old, next]), [key(next)]);
  assert.deepEqual(added([next], page), [key(next)]);
  for (const [index, value] of [[4, 20.74], [6, 1.85], [8, { ...metrics, lean4: 32.39 }],
      [9, { ...info, run: '2026-11-17' }], [9, { ...info, high: 26.5 }]] as const) {
    const changed = structuredClone(next);
    changed[index] = value;
    assert.deepEqual(added([changed]), [key(next)]);
  }
  next[8] = { ...metrics, lean4: 32.38 };
  assert.deepEqual(added([next]), []);
  const ledger: Ledger = { about: '', since: '2026-11-01', updated: '2026-12-01', columns: [], boards: {},
    rows: [[id, a.id, 'max', 'Codex CLI', '2026-11-17']] };
  updateLedger(ledger, before, snap([next]), '2026-12-23');
  assert.deepEqual(ledger.rows[1], [id, b.id, 'max', 'Codex CLI', '2026-11-17']);
});

test('GLEE contestant corrections and the FoodTruck source warning keep the original observation', () => {
  for (const [id, url, feed, model, setting, harness, target, targetSetting, score, released] of [
    ['glee', 'https://glee-competition.com/leaderboard', 'https://glee-competition.com/leaderboard-snapshot/overall-all.json',
      'claude-2', null, '2', '2', null, 1781.1, '2023-07-11'],
    ['foodtruck-bench', 'https://foodtruckbench.com', 'https://foodtruckbench.com/',
      'gemma-4-26b-a4b', 'median run; 30 days', null, 'gemma-4-26b-a4b', 'median run; 30 days; source warning ⚠️', 4386, '2026-04-02'],
  ] as const) {
    const models = [{ id: model, released }], boards = { [id]: { url, feed } };
    const old: Row = [id, model, setting, harness, score, released, null, null, { n: 10 }];
    const row: Row = [id, target, targetSetting, harness, score, harness ? null : released, null, null, { n: 10 }];
    const prev = snapshot({ boards, rows: [old] }, models);
    const read = (r: Row) => snapshot({ boards, rows: harness ? [] : [r], others: harness ? [r] : [] }, models);
    const data = ledger([id, model, setting, harness, first]);
    assert.deepEqual(updateLedger(data, prev, read(row), day).rows, []);
    assert.deepEqual(data.rows[1], [id, harness ? '~' + target : target, targetSetting, harness, first]);
    for (const changed of [row.with(4, score + 1), row.with(8, { n: 11 })])
      assert.equal(newPosts(prev, read(changed as Row), new Set()).rows.length, 1);
  }
});

test('The CRI release field identifies old LMCA results without a new post or a run date', () => {
  const id = 'lmca', feed = 'https://conceptualreasoning.ai/data/cri-scores.csv';
  const url = 'https://conceptualreasoning.ai/lmca';
  const model = 'gpt-3-5-turbo-nov-2023', former = 'gpt-3-5-turbo-jan-2024';
  const models = [{ id: model, released: '2023-11-06' }, { id: former, released: '2024-01-25' }];
  const src: Row = [id, former, null, null, 9.65, '2024-01-25', 0.000603, null, { mean: 0.79 }, { low: 4.565, high: 14.735 }];
  const dest: Row = [id, model, null, null, 9.65, '2023-11-06', 0.000603, null, { mean: 0.79 }, { low: 4.565, high: 14.735, reportedRelease: '2023-11-06' }];
  const snap = (rows: Row[], address = feed) => snapshot({ boards: { [id]: { url, feed: address } }, rows }, models);
  const history = ledger([id, former, null, null, first]);
  assert.deepEqual(updateLedger(history, snap([src]), snap([dest]), day).rows, []);
  assert.deepEqual(history.rows[1], [id, model, null, null, first]);
  for (const altered of [snap([src, dest]), snap([dest, dest]), snap([dest], feed + '?other')]) {
    assert.deepEqual(newPosts(snap([src]), altered, new Set()).rows, [key(dest)]);
  }
  for (const [col, value] of [[4, 9.7], [5, day], [6, 0.1], [8, { mean: 0.8 }], [9, { reportedRelease: first }]] as const) {
    const r: Row = [...dest];
    r[col] = value;
    assert.deepEqual(newPosts(snap([src]), snap([r]), new Set()).rows, [key(dest)]);
  }
});

test('DTBench keeps the earlier date when a December API entry leaves the October model page', () => {
  const id = 'dtbench', label = 'ministral-3b-2512', release = '2025-12-02';
  const boards = { [id]: { url: 'https://conceptualreasoning.ai/dtbench', feed: 'https://conceptualreasoning.ai/data/cri-scores.csv (100 * dtbench_accuracy)' } };
  const models = [{ id: 'ministral-3b', released: '2024-10-16' }];
  const a: Row = [id, 'ministral-3b', null, null, 51.73, '2024-10-16', null, null, { dtbench: 19.55 }, { run: release }];
  const b: Row = [id, label, null, null, 51.73, release, null, null, { dtbench: 19.55 }, { reportedRelease: release }];
  const snap = (r: Row) => snapshot({ boards, rows: [r] }, models);
  const next = snapshot({ boards, rows: [], others: [b] }, models);
  const history = ledger([id, a[1], null, null, first]);
  assert.deepEqual(updateLedger(history, snap(a), next, day).rows, []);
  assert.deepEqual(history.rows[1], [id, '~' + label, null, null, first]);
  const wrongDate: Row = [...a];
  wrongDate[9] = { run: first };
  assert.deepEqual(newPosts(snap(wrongDate), next, new Set()).rows, [rowKey(id, '~' + label, null, null)]);
});
