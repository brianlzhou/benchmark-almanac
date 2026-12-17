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
