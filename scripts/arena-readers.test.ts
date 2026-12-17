import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arenaCategoryRows, splitName } from './leaderboards/lmarena-elo.ts';
import { scoreValues } from './lib/score-precision.ts';
import textImage from './leaderboards/lmarena-text-to-image.ts';
import editImage from './leaderboards/lmarena-image-edit.ts';
import textVideo from './leaderboards/lmarena-text-to-video.ts';
import imageVideo from './leaderboards/lmarena-image-to-video.ts';
import editVideo from './leaderboards/lmarena-video-edit.ts';
import code from './leaderboards/code-arena.ts';
import { makeResolver } from './lib/models.ts';
import { snapshot, updateLedger, type Ledger } from './first-seen.ts';

type Raw = Parameters<typeof arenaCategoryRows>[0][number];
const date = '2026-12-15';
const item = (category: string, votes: number, rating: number, model = 'Qwen3.8-27B'): Raw => ({
  model_name: model, category, vote_count: votes, rating, rating_lower: rating - 7, rating_upper: rating + 7,
  variance: votes / 100, leaderboard_publish_date: date, license: 'Apache 2.0', organization: 'alibaba',
});
const small = item('overall', 562, 1437.73), large = item('overall', 41107, 1434.86);

test('a repeated Arena label retains separate votes, confidence intervals, direct categories and factuality in any order', () => {
  const data = [small, large, item('coding', 10712, 1498.88), item('hard_prompts', 26372, 1461.02),
    item('hard_prompts', 346, 1458.81)];
  const factuality = [item('overall', 562, 1453.42), item('overall', 41107, 1437.49)];
  for (const rows of [data, data.toReversed()]) for (const view of [factuality, factuality.toReversed()]) {
    const result = arenaCategoryRows(rows, [], { factuality: view });
    assert.equal(result.length, 2);
    const low = result.find(r => r.metrics?.votes === 562)!, high = result.find(r => r.metrics?.votes === 41107)!;
    assert.deepEqual([low.score, high.score], [1437.73, 1434.86]);
    assert.ok(result.every(r => r.model === small.model_name && !r.setting && !r.harness && r.date === date));
    assert.deepEqual([low.metrics?.['cat:coding'], high.metrics?.['cat:coding']], [undefined, 1498.88]);
    assert.deepEqual([low.metrics?.['cat:hard_prompts'], high.metrics?.['cat:hard_prompts']], [1458.81, 1461.02]);
    assert.deepEqual([low.metrics?.['cat:factuality'], high.metrics?.['cat:factuality']], [1453.42, 1437.49]);
    assert.equal(low.metrics?.['low:hard_prompts'], 1458.81 - 7);
    assert.equal(high.metrics?.['high:hard_prompts'], 1461.02 + 7);
    assert.equal(low.metrics?.['variance:factuality'], 5.62);
    assert.equal(high.metrics?.['variance:factuality'], 411.07);
  }
});

test('Code Arena keeps both Codex runs and withholds both ambiguous HTML ratings', () => {
  const run = (category: string, votes: number, rating: number) => item(category, votes, rating, 'GPT-5.3-Codex (Codex Harness)');
  const rows = [run('overall', 2618, 1406.3), run('overall', 3615, 1371.24), run('webdev-html', 398, 1423.09),
    run('webdev-html', 276, 1423.67), run('webdev-react', 3196, 1355.35), run('webdev-react', 2336, 1393.13),
    run('image_to_webdev', 2624, 1443.61)];
  const results = arenaCategoryRows(rows, ['image_to_webdev']);
  assert.equal(results.length, 2);
  assert.ok(results.every(r => r.model === 'GPT-5.3-Codex' && r.harness === 'Codex' && !r.setting));
  for (const r of results) {
    assert.equal(r.metrics?.['cat:webdev-react'], r.metrics?.votes === 2618 ? 1393.13 : 1355.35);
    assert.ok(!Object.keys(r.metrics ?? {}).some(k => k.endsWith(':webdev-html') || k.endsWith(':image_to_webdev')));
  }
});

test('duplicate categories never match by position, proximity, a different date or incomplete evidence', () => {
  const part = item('coding', 10712, 1498.88);
  const none = (rows: Raw[]) => {
    for (const r of arenaCategoryRows(rows)) assert.ok(!Object.keys(r.metrics ?? {}).some(k => k.includes(':')));
  };
  for (const wrong of [{ vote_count: 100 }, { vote_count: 0 }, { vote_count: null }, { vote_count: 1100.2 },
    { vote_count: 45000 }, { organization: 'different' }, { license: 'different' }, { leaderboard_publish_date: '2026-12-14' }]) {
    none([small, large, { ...part, ...wrong }]);
  }
  none([small, large, part, { ...part }]);
  none([small, large, part, item('coding', 2612, 1400)]);
  none([small, large, part, item('overall', 56000, 1434)]);
  none([small, large, part, item('coding', 255, 1350), item('coding', 211, 1420)]);
  none([large, part, { ...part }]);
  const [one] = arenaCategoryRows([{ ...large, vote_count: null }, { ...part, vote_count: null }]);
  assert.equal(one.metrics?.['cat:coding'], part.rating);
});

test('Code Arena resolves each explicit Flash checkpoint and keeps its first day separate from the old generic key', () => {
  const id = 'code-arena', flash = 'deepseek-v4-1-flash', resolve = makeResolver(code.aliases);
  const models = [{ id: flash }, { id: flash + '-1017' }, { id: flash + '-1214' }];
  const boards = { [id]: { url: code.url, feed: code.feed } };
  const before = snapshot({ boards, rows: [[id, flash, 'max', null, 1655.88]] }, models);
  const rows: Parameters<typeof snapshot>[0]['rows'] = [];
  for (const version of ['1017', '1214']) {
    const name = splitName('DeepSeek-V4.1-Flash-2026' + version + ' (Max)', date);
    const match = resolve(name.model, name.date);
    assert.equal(match?.id, flash + '-' + version);
    assert.equal(match?.setting, 'max');
    assert.equal(name.date, date);
    rows.push([id, match!.id, match!.setting!, null, version === '1017' ? 1656.23 : 1709.62]);
  }
  assert.equal(resolve('DeepSeek-V4.1-Flash (Max)')?.id, flash);
  const after = snapshot({ boards, rows }, models);
  const ledger: Ledger = { about: '', since: '2026-11-08', updated: '2026-12-10', columns: [], boards: {},
    rows: [[id, flash, 'max', null, '2026-12-10']] };
  assert.equal(updateLedger(ledger, before, after, '2026-12-16').rows.length, 2);
  assert.deepEqual(ledger.rows.map(r => [r[1], r[4]]), [[flash, '2026-12-10'],
    [flash + '-1017', '2026-12-16'], [flash + '-1214', '2026-12-16']]);
  assert.equal(updateLedger(ledger, before, after, '2026-12-17').rows.length, 0);
});

test('another overall observation under the same Arena label does not invent an additional first day', () => {
  const id = 'lmarena-elo', model = 'qwen-3-8-27b';
  const boards = { [id]: { url: 'https://arena.ai/leaderboard/text', feed: 'style-controlled text' } };
  const view = (scores: number[]) => snapshot({ boards, rows: scores.map(s => [id, model, null, null, s]) }, [{ id: model }]);
  const prior = view([1435.03]), now = view([1437.73, 1434.86]);
  const ledger: Ledger = { about: '', since: '2026-11-08', updated: '2026-12-10', columns: [], boards: {}, rows: [] };
  assert.equal(updateLedger(ledger, prior, now, '2026-12-16').rows.length, 0);
  assert.equal(ledger.rows.length, 0);
  ledger.rows.push([id, model, null, null, '2026-12-10']);
  updateLedger(ledger, prior, now, '2026-12-16');
  assert.deepEqual(ledger.rows, [[id, model, null, null, '2026-12-10']]);
});

test('media boards retain six-digit vote counts and category ratings at headline precision', () => {
  const total = item('overall', 284438, 1438.426);
  for (const board of [textImage, editImage, textVideo, imageVideo, editVideo]) {
    const [row] = arenaCategoryRows([total, item('agentic', 123456, 1317.758),
      { ...item('art', 4, 1026), leaderboard_publish_date: '2025-01-24' }], [], {}, true);
    const { score, metrics } = scoreValues(row, false, board.exactMetrics);
    assert.equal(score, 1438.43);
    assert.equal(metrics.votes, 284438);
    if (board.parts) {
      assert.equal(metrics['votes:agentic'], 123456);
      assert.equal(metrics['cat:agentic'], 1317.76);
      assert.equal(board.stats?.['votes:agentic'].unit, 'count');
      assert.equal(metrics['votes:art'], undefined);
      assert.equal(metrics['cat:art'], undefined);
    }
  }
});

test('unavailable or ambiguous category votes stay absent', () => {
  const [one] = arenaCategoryRows([large, { ...item('art', 1, 1100), vote_count: null }], [], {}, true);
  assert.equal(one.metrics?.['cat:art'], 1100);
  assert.equal(one.metrics?.['votes:art'], undefined);
  const ambiguous = arenaCategoryRows([large, small, item('art', 71, 1100)], [], {}, true);
  assert.ok(ambiguous.every(r => r.metrics?.['votes:art'] === undefined && r.metrics?.['cat:art'] === undefined));
});
