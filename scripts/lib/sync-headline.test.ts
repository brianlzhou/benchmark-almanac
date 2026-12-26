import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ROOT } from './util.ts';

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'almanac-headline-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['data/scores', 'scripts/lib', 'scripts/leaderboards', 'src/lib']) mkdirSync(join(root, dir), { recursive: true });
  const copy = (file: string) => copyFileSync(join(ROOT, file), join(root, file));
  copy('package.json');
  copy('scripts/sync-leaderboards.ts');
  copy('src/lib/source-pauses.ts');
  copy('src/lib/measure-tables.ts');
  copy('scripts/lib/board-tables.ts');
  copy('scripts/lib/board-identities.ts');
  for (const name of ['util', 'scores', 'models', 'local-boards', 'not-models', 'feed-fields', 'html', 'score-precision']) {
    copy('scripts/lib/' + name + '.ts');
  }
  const put = (file: string, content: string) => writeFileSync(join(root, file), content);
  const read = (file: string) => JSON.parse(readFileSync(join(root, 'data/scores', file + '.json'), 'utf8'));
  put('data/benchmarks.json', '[{"id":"dynamic"},{"id":"fixed"}]');
  put('data/models.json', '[{"id":"example","name":"Example"}]');
  return { root, put, read };
}

test('a scoring rule from a feed changes only with its rows', (t) => {
  const { root, put, read } = fixture(t);
  put('scripts/leaderboards/dynamic.ts', `export default {
    benchmark: 'dynamic', headlineFromFeed: true,
    async fetch() {
      this.headline = process.env.TEST_RULE;
      if (this.headline === 'broken') throw new Error('missing results');
      return [{model: 'Example', score: this.headline === 'first' ? 3 : 4}];
    }
  };`);
  put('scripts/leaderboards/fixed.ts', `export default {
    benchmark: 'fixed', headline: 'Plain mean',
    async fetch() { return [{model: 'Example', score: 1}]; }
  };`);
  function run(rule: string, ...args: string[]) {
    const result = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', ...args], {
      cwd: root, env: { ...process.env, TEST_RULE: rule }, encoding: 'utf8',
    });
    assert.equal(result.status, rule === 'broken' ? 1 : 0, result.stdout + result.stderr);
    const { boards } = read('leaderboards');
    assert.equal(boards.fixed.headline, 'Plain mean');
    if (rule === 'broken') assert.match(boards.dynamic.failed.error, /missing results/);
    else assert.equal(boards.dynamic.failed, undefined);
    return [boards.dynamic.headline, read('rows/d').rows[0][4]];
  }
  assert.deepEqual(run('first'), ['first', 3]);
  assert.deepEqual(run('next', '--only', 'fixed'), ['first', 3]);
  assert.deepEqual(run('next', '--parts-only'), ['first', 3]);
  assert.deepEqual(run('broken', '--only', 'dynamic'), ['first', 3]);
  assert.deepEqual(run('next', '--only', 'dynamic'), ['next', 4]);

  // Reading or merely registering the importer must leave a paused board's archive unchanged.
  const stored = read('leaderboards');
  stored.boards.dynamic.url = 'https://voicearena.com/example';
  stored.boards.dynamic.failed = { date: '2025-01-01', error: 'prior failure' };
  put('data/scores/leaderboards.json', JSON.stringify(stored));
  const shard = read('rows/d');
  put('scripts/leaderboards/dynamic.ts', `export default {
    benchmark: 'dynamic', url: 'https://voicearena.com/example', headline: 'Changed',
    async fetch() { throw new Error('attempted paused read'); }
  };`);
  for (const args of [['--only', 'dynamic'], [], ['--rematch']]) {
    const res = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', ...args], { cwd: root, encoding: 'utf8' });
    assert.equal(res.status, 0, res.stdout + res.stderr);
    const after = read('leaderboards');
    if (args[0] === '--only') assert.deepEqual(after, stored);
    assert.deepEqual(after.boards.dynamic, stored.boards.dynamic);
    assert.deepEqual(read('rows/d'), shard);
  }
});

test('only an exact replay of both row sets clears a pinned capture failure', (t) => {
  const { root, put, read } = fixture(t);
  const url = 'https://example.org/archive/2025-01-01';
  put('scripts/leaderboards/fixed.ts', `const url = ${JSON.stringify(url)};
    const mode = process.env.TEST_REPLAY;
    const archived = { url: mode === 'different' ? url + '/other' : url, date: '2025-01-01' };
    export default {
      benchmark: 'fixed', url, feed: archived.url, static: 'paper',
      archived: mode === 'fallback' ? undefined : archived,
      async fetch() {
        if (mode === 'offline') throw new Error('unavailable');
        if (mode === 'fallback') this.archived = archived;
        return [
          {model: 'Example', score: mode === 'matched' ? 2 : 1},
          {model: 'Unlisted example', score: mode === 'unlisted' ? 4 : 3},
        ];
      }
    };`);
  function replay(mode: string, status: number) {
    const result = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', '--only', 'fixed'], {
      cwd: root, env: { ...process.env, TEST_REPLAY: mode }, encoding: 'utf8',
    });
    assert.equal(result.status, status, result.stdout + result.stderr);
    return read('leaderboards').boards.fixed;
  }
  const board = replay('initial', 0);
  assert.equal(board.feed, url);
  assert.equal(board.retrieved, '2025-01-01');
  const shard = read('rows/f');
  assert.equal(shard.rows.length, 1);
  assert.equal(shard.others.length, 1);
  for (const mode of ['offline', 'matched', 'unlisted', 'different', 'fallback']) {
    assert.ok(replay(mode, 1).failed, mode);
    assert.deepEqual(read('rows/f'), shard);
    assert.deepEqual(replay('restored', 0), board);
    assert.deepEqual(read('rows/f'), shard);
  }
});

test('one capture refreshes the index and separate tables together, and a failed read replaces neither', (t) => {
  const { root, put, read } = fixture(t);
  const table = {
    key: 'scores', title: 'Separate results', condition: 'Setting A',
    locator: 'Dashboard', source: 'https://example.org/', retrieved: '2026-01-02',
    columns: [{ name: 'Accuracy', unit: '%', better: 'higher', kind: 'score', definition: 'Correct answers' }],
    rows: [{ label: 'Example', values: [3] }],
  };
  put('data/measure-tables.json', JSON.stringify({ fixed: [table] }, null, 2));
  put('scripts/leaderboards/dynamic.ts', `export default {
    benchmark: 'dynamic',
    async fetch() { throw new Error('a second read would use a different snapshot'); },
    async fetchWithTables() {
      const value = Number(process.env.TEST_VALUE);
      const table = ${JSON.stringify(table)};
      table.rows[0].values = [value];
      return { rows: [{ model: 'Example', score: value / 2 }], tables: { fixed: [table] } };
    }
  };`);
  function run(value: number, ...args: string[]) {
    const result = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', '--only', 'dynamic', ...args], {
      cwd: root, env: { ...process.env, TEST_VALUE: String(value) }, encoding: 'utf8',
    });
    assert.equal(result.status, value > 100 ? 1 : 0, result.stdout + result.stderr);
    const saved = JSON.parse(readFileSync(join(root, 'data/measure-tables.json'), 'utf8'));
    assert.equal(!!read('leaderboards').boards.dynamic.failed, value > 100);
    return [read('rows/d').rows[0][4], saved.fixed[0].rows[0].values[0]];
  }
  assert.deepEqual(run(8), [4, 8]);
  assert.deepEqual(run(12, '--dry'), [4, 8]);
  assert.deepEqual(run(112), [4, 8]);
  assert.deepEqual(run(12), [6, 12]);
});

test('colliding aliases keep the old rows and do not prevent a second board from rematching', (t) => {
  const { root, put, read } = fixture(t);
  put('scripts/leaderboards/dynamic.ts', `export default {
    benchmark: 'dynamic',
    async fetch() { return [{model:'Example',score:4},{model:'Another label',score:6}]; }
  };`);
  put('scripts/leaderboards/fixed.ts', `export default {
    benchmark: 'fixed',
    async fetch() { return [{model:'Another label',score:5}]; }
  };`);
  function run(expected: number, ...args: string[]) {
    const result = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', ...args], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, expected, result.stdout + result.stderr);
    return result.stdout;
  }
  run(0);
  const initial = read('rows/d');
  assert.equal(initial.rows.length, 1);
  assert.equal(initial.others.length, 1);
  put('data/models.json', '[{"id":"example","name":"Example","aliases":["Another label"]}]');
  assert.match(run(0, '--rematch'), /Skipping rematch: dynamic/);
  assert.deepEqual(read('rows/d'), initial);
  assert.equal(read('leaderboards').boards.dynamic.failed, undefined);
  assert.equal(read('rows/f').rows[0][1], 'example');
  assert.equal(read('rows/f').others.length, 0);
  assert.match(run(1, '--only', 'dynamic'), /new or enlarged duplicate/);
  assert.match(read('leaderboards').boards.dynamic.failed.error, /example, 1 to 2/);
  assert.deepEqual(read('rows/d'), initial);
});

function scopedFixture(t: TestContext) {
  const { root, put, read } = fixture(t);
  const text = (file: string) => readFileSync(join(root, 'data/scores', file + '.json'), 'utf8');
  const save = (file: string, value: string) => put('data/scores/' + file + '.json', value);
  mkdirSync(join(root, 'data/scores/rows'));
  put('scripts/leaderboards/alias.ts', `import { bodyHooks } from '../lib/util.ts';
    export default {
      benchmark: 'dynamic', url: 'https://example.org/new', feed: 'new',
      host: 'Updated', sources: { current: { url: 'https://example.org/current' } },
      async fetch() {
        if (process.env.FAIL) throw new Error('unavailable');
        for (const hook of bodyHooks) hook(this.url, JSON.stringify([1,2,3].map(n => ({ model: 'Name ' + n, cost: n }))));
        return [{ model: 'Example', score: 8, source: 'current' },
          { model: 'Other A', score: 1 }, { model: 'Other B', score: 4 }];
      }
    };`);
  put('scripts/leaderboards/fixed.ts', `export default {
    benchmark: 'fixed', host: 'Changed elsewhere', headline: 'Changed elsewhere',
    async fetch() { return [{ model: 'Example', score: 9 }]; }
  };`);
  const run = (args: string[], fail = false, status = fail ? 1 : 0) => {
    const result = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', ...args], {
      cwd: root, env: { ...process.env, FAIL: fail ? 'yes' : '' }, encoding: 'utf8',
    });
    assert.equal(result.status, status, result.stdout + result.stderr);
    return result.stdout;
  };
  return { root, put, read, text, save, run };
}

test('--local loads only registered files and leaves other boards and global timestamps intact', t => {
  const { put, read, text, save, run } = scopedFixture(t);
  put('scripts/lib/local-boards.ts', "export const LOCAL_BOARDS = { alias: 'Local reader' };");
  put('scripts/leaderboards/unrelated.ts', "throw new Error('loaded an unrelated reader');");
  const fixed = '"fixed": { "headline":"Keep this label", "retrieved":"2001-01-01" }';
  const neighbor = '{"rows":[["fixed","example",null,null,3.1200,null]],"others":[]}';
  save('leaderboards', `{"retrieved":"2001-01-01","boards":{${fixed},"dynamic":{"host":"Original"}},"columns":[]}`);
  save('rows/f', neighbor);
  save('field-review', '{"updated":"2001-01-01","boards":{"fixed":[{"field":"preserve"}]}}');
  const before = text('leaderboards');
  assert.doesNotMatch(run(['--local', '--dry']), /unrelated reader/);
  assert.equal(text('leaderboards'), before);
  assert.doesNotMatch(run(['--local']), /unrelated reader/);
  const after = read('leaderboards');
  assert.equal(after.retrieved, '2001-01-01');
  assert.equal(after.boards.dynamic.local, true);
  assert.equal(after.boards.dynamic.host, 'Updated');
  assert.equal(read('rows/d').rows[0][4], 8);
  assert.equal(read('field-review').updated, '2001-01-01');
  assert.equal(read('field-review').boards.fixed[0].field, 'preserve');
  assert.ok(text('leaderboards').includes(fixed));
  assert.equal(text('rows/f'), neighbor);
  for (const mode of ['--parts-only', '--rematch']) {
    run(['--local', mode]);
    assert.ok(text('leaderboards').includes(fixed));
    assert.equal(text('rows/f'), neighbor);
  }
});

test('--local retains failed or paused reads and checks file names even when a benchmark ID matches', t => {
  const { put, read, text, save, run } = scopedFixture(t);
  const old = { host: 'Original', retrieved: '2001-01-01', local: true };
  save('leaderboards', JSON.stringify({ retrieved: old.retrieved, boards: { dynamic: old }, columns: [] }));
  const shard = '{"rows":[["dynamic","example",null,null,3.120,null]],"others":[]}';
  save('rows/d', shard);
  // The alias reader serves the dynamic benchmark. A missing dynamic.ts is still a configuration error.
  put('scripts/lib/local-boards.ts', "export const LOCAL_BOARDS = { alias: 'one', dynamic: 'two' };");
  const before = text('leaderboards');
  assert.match(run(['--local'], false, 1), /No importer for: dynamic/);
  assert.equal(text('leaderboards'), before);
  put('scripts/lib/local-boards.ts', "export const LOCAL_BOARDS = { alias: 'one' };");
  run(['--local'], true);
  const { failed, ...kept } = read('leaderboards').boards.dynamic;
  assert.equal(failed.error, 'unavailable');
  assert.deepEqual(kept, old);
  assert.equal(text('rows/d'), shard);
  put('scripts/leaderboards/alias.ts', `export default {
    benchmark: 'dynamic', url: 'https://voicearena.com/archive', async fetch() { throw new Error('paused'); }
  };`);
  const stopped = text('leaderboards');
  assert.match(run(['--local']), /paused pending permission/);
  assert.equal(text('leaderboards'), stopped);
  assert.equal(text('rows/d'), shard);
});

test('--only preserves raw neighboring entries, manual matches, stale files and global dates', t => {
  const { put, read, text, save, run } = scopedFixture(t);
  const old = '2001-01-01';
  const fixed = '"fixed": { "host":"Original", "rows":2, "stats":{"cost":{"n":1.00}} }';
  const other = '["detached","Z",null,null,7.100,null], ["detached","A",null,null,5e-2,null]';
  const paused = '["disabled","Paused",null,null,3.20,null]';
  const watch = '"fixed": [ { "share":0.500, "sample":"} , ] \\" [" } ]';
  const neighbor = '{"others":[],"rows":[["fixed","z",null,null,7.12300,null],["fixed","a",null,null,2,null]]}';
  save('leaderboards', `{"retrieved":"${old}","boards":{${fixed},"disabled":{"url":"https://voicearena.com/","failed":{"error":"prior"}},"dynamic":{"retrieved":"${old}"}},"columns":[],"unread":{"missing":{"error":"keep"}}}`);
  save('rows/d', `{"rows":[${other},["dynamic","old",null,null,2,null],${paused}],"others":[${other}]}`);
  save('rows/f', neighbor);
  save('rows/q', '{"rows":[],"others":[]}');
  save('feed-fields', '{"note":"keep","boards":{"missing":["unknown"],"fixed":[ "amount" ]}}');
  save('field-review', `{"updated":"${old}","boards":{${watch}}}`);
  put('scripts/leaderboards/disabled.ts', `export default {
    benchmark: 'disabled', async fetch() { throw new Error('paused'); }
  };`);
  const files = ['leaderboards', 'rows/d', 'rows/f', 'rows/q', 'feed-fields', 'field-review'];
  const before = files.map(text);
  run(['--only', 'alias,disabled', '--dry']);
  run(['--only', 'disabled']);
  run(['--only', 'alias,missing'], false, 1);
  assert.deepEqual(files.map(text), before);
  run(['--only', 'alias,disabled']);
  const index = read('leaderboards');
  assert.equal(index.retrieved, old);
  assert.notEqual(index.boards.dynamic.retrieved, old);
  assert.equal(index.unread.missing.error, 'keep');
  assert.equal(index.boards.disabled.failed.error, 'prior');
  assert.ok(text('leaderboards').includes(fixed));
  assert.equal(text('rows/f'), neighbor);
  assert.equal(text('rows/q'), before[3]);
  assert.ok(text('rows/d').includes(paused));
  assert.equal(text('rows/d').split(other).length, 3);
  assert.deepEqual(read('rows/d').rows[2].slice(0, 5), ['dynamic', 'example', null, null, 8]);
  assert.deepEqual(read('rows/d').others.slice(-2).map((row: unknown[]) => row[4]), [4, 1]);
  assert.equal(read('field-review').updated, old);
  assert.ok(text('field-review').includes(watch));
  assert.equal(read('field-review').boards.dynamic[0].field, 'cost');
  assert.deepEqual(read('feed-fields').boards.dynamic, ['cost', 'model']);
  assert.deepEqual(read('feed-fields').boards.missing, ['unknown']);
  const once = files.map(text);
  run(['--only', 'dynamic']);
  assert.deepEqual(files.map(text), once);
  put('data/field-decisions.json', '{"boards":{"dynamic":{"cost":"reviewed"}}}');
  run(['--only', 'dynamic']);
  assert.equal(read('field-review').boards.dynamic, undefined);
  assert.ok(text('field-review').includes(watch));
  run(['--only'], false, 1);
  run(['--only', 'alias', '--local'], false, 1);
});

test('--only keeps source metadata with failed rows and clears an unread failure on recovery', t => {
  const { read, text, save, run } = scopedFixture(t);
  const old = { host: 'Previous', feed: 'old', sources: { prior: { url: 'https://example.org/prior' } }, retrieved: '2001-01-01' };
  save('leaderboards', JSON.stringify({ retrieved: '2000-01-01', boards: { dynamic: old }, columns: [] }));
  const shard = '{"rows":[["dynamic","example",null,null,3.120,null,null,null,null,{"source":"prior"}]],"others":[]}';
  save('rows/d', shard);
  run(['--only', 'dynamic'], true);
  const { failed, ...kept } = read('leaderboards').boards.dynamic;
  assert.equal(failed.error, 'unavailable');
  assert.deepEqual(kept, old);
  assert.equal(text('rows/d'), shard);
  run(['--only', 'dynamic']);
  assert.equal(read('leaderboards').boards.dynamic.sources.current.url, 'https://example.org/current');
  assert.equal(read('rows/d').rows[0][9].source, 'current');
  assert.equal(read('leaderboards').boards.dynamic.failed, undefined);
  save('leaderboards', '{"retrieved":null,"boards":{},"columns":[]}');
  run(['--only', 'dynamic'], true);
  assert.equal(read('leaderboards').unread.dynamic.error, 'unavailable');
  run(['--only', 'dynamic']);
  assert.equal(read('leaderboards').unread, undefined);
  assert.equal(read('leaderboards').retrieved, null);
  run([]);
  assert.ok(read('leaderboards').retrieved);
  assert.equal(read('leaderboards').boards.fixed.host, 'Changed elsewhere');
  assert.equal(read('field-review').updated, read('leaderboards').retrieved);
  assert.equal(text('feed-fields').split('\n')[1],
    `  "note": "The record fields each board's feed published at the last sync (scripts/lib/feed-fields.ts).",`);
  assert.equal(text('field-review').split('\n')[1],
    `  "note": "Fields a board publishes that its importer may drop, or that the board added since the last sync. Wire them into the importer, or mark them reviewed in data/field-decisions.json.",`);
});

test('--only respects the chosen IDs during offline rematching and metadata updates', t => {
  const { put, read, save, run } = scopedFixture(t);
  save('leaderboards', '{"retrieved":"2001-01-01","boards":{"dynamic":{"rows":0},"fixed":{"rows":0,"host":"First"}},"columns":[]}');
  for (const id of ['fixed', 'dynamic']) save('rows/' + id[0], JSON.stringify({ rows: [], others: [[id, 'Alias', null, null, 4, '2020-01-02']] }));
  put('data/models.json', '[{"id":"example","name":"Example","aliases":["Alias"],"released":"2019-01-01"}]');
  run(['--only', 'alias', '--parts-only']);
  assert.equal(read('leaderboards').boards.dynamic.host, 'Updated');
  assert.equal(read('leaderboards').boards.fixed.host, 'First');
  run(['--only', 'dynamic', '--rematch']);
  assert.equal(read('rows/d').rows[0][9].run, '2020-01-02');
  assert.equal(read('rows/d').rows[0][5], '2019-01-01');
  assert.equal(read('rows/d').others.length, 0);
  assert.equal(read('rows/f').others.length, 1);
  assert.equal(read('leaderboards').retrieved, '2001-01-01');
});

test('--only updates two IDs in a legacy index without moving other rows or bypassing the drop guard', t => {
  const { put, read, save, text, run } = scopedFixture(t);
  put('data/benchmarks.json', '[{"id":"dynamic"},{"id":"delta"},{"id":"fixed"}]');
  put('scripts/leaderboards/delta.ts', `export default {
    benchmark: 'delta', async fetch() { return [{ model: 'Example', score: 6 }]; }
  };`);
  const before = Array.from({ length: 20 }, (_, i) => ['dynamic', 'example', String(i), null, i, null]);
  const preserved = '["fixed","example",null,null,3.000,null]';
  save('leaderboards', `{"retrieved":"2000-01-01","columns":[],"boards":{"dynamic":{"rows":20},"fixed":{"rows":1}},"rows":[${preserved},${before.map(r => JSON.stringify(r)).join(',')}],"others":[]}`);
  assert.match(run(['--only', 'dynamic,delta'], false, 1), /3 entries against 20/);
  let index = read('leaderboards');
  assert.equal(index.boards.delta.rows, 1);
  assert.equal(index.rows.length, 22);
  assert.deepEqual(index.rows.filter((r: string[]) => r[0] === 'dynamic'), before);
  run(['--only', 'dynamic,delta', '--allow-drop']);
  index = read('leaderboards');
  assert.equal(index.rows.length, 3);
  assert.equal(index.others.length, 2);
  assert.equal(index.boards.dynamic.failed, undefined);
  assert.equal(index.retrieved, '2000-01-01');
  assert.ok(text('leaderboards').includes(preserved));
});

test('fixed boards can retain the labels on reported intervals without ranking them as new parts', (t) => {
  const { root, put, read } = fixture(t);
  const make = (id: string, fixed: boolean, enabled: boolean) => put('scripts/leaderboards/' + id + '.ts',
    'export default ' + JSON.stringify({
      benchmark: id, url: 'https://example.org/' + id, static: fixed ? 'paper' : undefined,
      preserveSpreadLabels: enabled,
      parts: { hr: { name: 'Human Resources' } },
      stats: { hr: { name: 'Wrong part label' }, hrStd: { name: 'Standard deviation', unit: '%' },
        reportLow: { name: 'Lower bound', unit: 'count' }, unusedLow: { name: 'Missing' }, count: { name: 'Count' } },
    }).slice(0, -1) + ',async fetch() { return [{ model:"Example", score:2, metrics:{hr:2,hrStd:1,reportLow:1,count:3} }]; }}');
  function selected() {
    const result = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', '--only', 'dynamic,fixed'], {
      cwd: root, env: process.env, encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return read('leaderboards').boards;
  }
  make('dynamic', false, true);
  make('fixed', true, true);
  const { dynamic, fixed } = selected();
  assert.deepEqual(Object.keys(dynamic.stats), ['count']);
  assert.deepEqual(fixed.parts, { hr: { name: 'Human Resources' } });
  assert.deepEqual(Object.keys(fixed.stats), ['hrStd', 'reportLow', 'count']);
  assert.equal(fixed.stats.hrStd.unit, '%');
  assert.equal(fixed.stats.reportLow.unit, 'count');
  make('fixed', true, false);
  assert.deepEqual(Object.keys(selected().fixed.stats), ['count']);
});

test('live standard errors stay paired with observed measures across reads and label refreshes', (t) => {
  const { root, put, read } = fixture(t);
  put('scripts/leaderboards/dynamic.ts', `export default {
    benchmark: 'dynamic', url: 'https://example.org/', preserveSpreadLabels: 'standard-errors',
    parts: { honesty: 'Honesty' },
    stats: {
      stderr: { name: 'Standard error', unit: '%' }, honestyStderr: { name: 'Honesty error', unit: '%' },
      otherStderr: { name: 'No observation' }, unusedStderr: { name: 'Missing error' },
      rankedStderr: { name: 'Wrong direction', better: 'higher' }, low: { name: 'Lower bound' }
    },
    async fetch() { return [{ model: 'Example', score: 75,
      metrics: { stderr: 0, honesty: 90, honestyStderr: 2, otherStderr: 1, unused: 1, ranked: 1, rankedStderr: 1, low: 60 } }]; }
  }`);
  for (const flags of [[], ['--parts-only']]) {
    const r = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', '--only', 'dynamic', ...flags], {
      cwd: root, env: process.env, encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const { stats, parts } = read('leaderboards').boards.dynamic;
    assert.deepEqual(Object.keys(stats), ['stderr', 'honestyStderr']);
    assert.equal(stats.honestyStderr.unit, '%');
    assert.deepEqual(Object.keys(parts), ['honesty']);
  }
});

test('parts from a feed change only with their results', t => {
  const { root, put, read } = fixture(t);
  function importer(dynamic: boolean) {
    put('scripts/leaderboards/dynamic.ts', 'export default { benchmark: "dynamic", partsFromFeed: ' + dynamic +
      ', parts: { task: { name: "Placeholder", group: "Task" } }, async fetch() { ' +
      'if (process.env.GROUP === "broken") throw new Error("Unavailable"); ' +
      'this.parts.task = { name: "From feed", group: process.env.GROUP, unit: "%" }; ' +
      'return [{ model: "Example", score: 3, metrics: { task: 3 } }]; } };');
  }
  function run(group: string, ...args: string[]) {
    const result = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', ...args], {
      cwd: root, env: { ...process.env, GROUP: group }, encoding: 'utf8',
    });
    assert.equal(result.status, group === 'broken' ? 1 : 0, result.stdout + result.stderr);
    return read('leaderboards').boards.dynamic.parts.task;
  }
  importer(true);
  const original = { name: 'From feed', group: 'Original', unit: '%' };
  assert.deepEqual(run('Original'), original);
  const shard = read('rows/d');
  for (const mode of ['--parts-only', '--rematch']) {
    assert.deepEqual(run('Unused', mode), original);
    assert.deepEqual(read('rows/d'), shard);
  }
  assert.deepEqual(run('broken'), original);
  assert.deepEqual(read('rows/d'), shard);
  assert.deepEqual(run('Updated', '--only', 'dynamic'), { ...original, group: 'Updated' });
  importer(false);
  assert.deepEqual(run('Unused', '--parts-only'), { name: 'Placeholder', group: 'Task' });
});

test('live percentage intervals require a declared measure and both unranked bounds', (t) => {
  const { root, put, read } = fixture(t);
  put('scripts/leaderboards/dynamic.ts', `export default {
    benchmark: 'dynamic', url: 'https://example.org/', preserveSpreadLabels: 'percentage-intervals',
    stats: {
      win: { name: 'Win rate', unit: '%' }, winLow: { name: 'Lower bound', unit: '%' }, winHigh: { name: 'Upper bound', unit: '%' },
      missing: { name: 'One bound', unit: '%' }, missingLow: { name: 'Lower', unit: '%' }, missingHigh: { name: 'Upper', unit: '%' },
      absentLow: { name: 'Lower', unit: '%' }, absentHigh: { name: 'Upper', unit: '%' },
      count: { name: 'Count', unit: 'count' }, countLow: { name: 'Lower', unit: '%' }, countHigh: { name: 'Upper', unit: '%' },
      bad: { name: 'Another rate', unit: '%' }, badLow: { name: 'Lower', unit: '%' }, badHigh: { name: 'Upper', unit: '%', better: 'higher' }
    },
    async fetch() { return [{ model: 'Example', score: 80,
      metrics: { win: 4, winLow: 0, winHigh: 12, missing: 10, missingLow: 0, absentLow: 2, absentHigh: 3,
        count: 6, countLow: 3, countHigh: 12, bad: 10, badLow: 1, badHigh: 12 } }]; }
  }`);
  for (const flags of [[], ['--parts-only']]) {
    const r = spawnSync(process.execPath, ['scripts/sync-leaderboards.ts', '--only', 'dynamic', ...flags], {
      cwd: root, env: process.env, encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.deepEqual(Object.keys(read('leaderboards').boards.dynamic.stats), ['win', 'winLow', 'winHigh', 'missing', 'count', 'bad']);
  }
});
