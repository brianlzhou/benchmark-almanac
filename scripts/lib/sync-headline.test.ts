import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ROOT } from './util.ts';

test('a scoring rule from a feed changes only with its rows', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'almanac-headline-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['data/scores', 'scripts/lib', 'scripts/leaderboards', 'src/lib']) mkdirSync(join(root, dir), { recursive: true });
  const copy = (file: string) => copyFileSync(join(ROOT, file), join(root, file));
  copy('package.json');
  copy('scripts/sync-leaderboards.ts');
  copy('src/lib/source-pauses.ts');
  for (const name of ['util', 'scores', 'models', 'local-boards', 'not-models', 'feed-fields', 'html', 'score-precision']) {
    copy('scripts/lib/' + name + '.ts');
  }
  const put = (file: string, content: string) => writeFileSync(join(root, file), content);
  const read = (file: string) => JSON.parse(readFileSync(join(root, 'data/scores', file + '.json'), 'utf8'));
  put('data/benchmarks.json', '[{"id":"dynamic"},{"id":"fixed"}]');
  put('data/models.json', '[{"id":"example","name":"Example"}]');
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
