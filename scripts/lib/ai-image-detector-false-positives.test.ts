import assert from 'node:assert/strict';
import test from 'node:test';
import { fixedSource } from '../../src/lib/fixed-sources.ts';
import board, { readDetectorResults } from '../leaderboards/ai-image-detector-false-positives.ts';
import { bodyHooks } from './util.ts';

const rate = (n: number, total: number) => Math.round(1000 * n / total) / 10;
function group(total: number, tp: number, fp: number, exact: number) {
  return {
    total, tp, recall_pct: rate(tp, total), precision_pct: rate(tp, tp + fp),
    provider_attribution_pct: rate(exact, total), provider_attribution_when_classified_pct: rate(exact, tp),
    per_provider: { dummy: { count: total, detected_ai: tp, exact_provider: exact } },
  };
}

// Two configurations share the same base detector and false positive rate. The second detects more AI images.
function fixture() {
  const results = Array.from({ length: 20 }, (_, i) => {
    const fp = i < 2 ? 0 : i === 19 ? 200 : i - 1;
    const native_ai = group(125, 80 + i, fp, 2 * i);
    const arena_ai = group(253, 121 + i, fp, i);
    const { total, tp, recall_pct, ...other } = group(378, 201 + 2 * i, fp, 3 * i);
    return {
      model_id: i < 2 ? 'example/base + head-' + i : 'example/detector-' + i,
      revision: i < 2 ? 'a'.repeat(10) + '+' + String(i).repeat(10) : 'f'.repeat(i === 2 ? 10 : 40),
      license: 'test license', weights_mb: 44.1095, median_cpu_ms: 159.765,
      repo_updated_at: '2026-10-17T10:00:00Z', weights_updated_at: '2026-10-10T10:00:00Z',
      non_ai_total: 200, non_ai_fp: fp, non_ai_fpr_pct: fp / 2,
      slice_fpr_pct: {
        camera_photo: Math.min(100, 2 * fp), ui_screenshot: fp === 200 ? 100 : 0,
        science_diagram: fp === 200 ? 100 : 0, scanned_document: fp === 200 ? 100 : 0,
      },
      ai_total: total, ai_tp: tp, ai_recall_pct: recall_pct, ...other, native_ai, arena_ai,
    };
  });
  return { non_ai_count: 200, native_ai_count: 125, arena_ai_count: 253, results };
}

test('false positives use percentages, keep detector revisions distinct and break ties by recall', () => {
  const input = fixture();
  const rows = readDetectorResults(JSON.stringify(input));
  assert.equal(rows.length, 20);
  assert.deepEqual(rows.map(r => r.model), [1, 0, ...Array.from({ length: 18 }, (_, i) => i + 2)].map(i => input.results[i].model_id));
  assert.deepEqual(rows.slice(0, 3).map(r => r.score), [0, 0, 0.5]);
  assert.equal(rows.at(-1)?.score, 100);
  assert.equal(Object.keys(board.parts).length, 4);
  assert.equal(Object.keys(board.stats).length, 22);
  assert.ok(Object.values(board.parts).every(p => p.unit === '%' && p.better === 'lower'));
  assert.equal(Object.values(board.stats).filter(s => s.unit === '%' && s.better === 'higher').length, 12);
  for (const row of rows) {
    const source = input.results.find(r => row.model === r.model_id)!;
    assert.equal(row.setting, source.revision);
    assert.equal(row.license, source.license);
    assert.equal(row.open, true);
    assert.equal(row.preserveSourceNumbers, true);
    assert.deepEqual(Object.keys(row).sort(), ['license', 'metrics', 'model', 'open', 'preserveSourceNumbers', 'score', 'setting']);
    assert.deepEqual(Object.keys(row.metrics!).sort(), [...Object.keys(board.parts), ...Object.keys(board.stats)].sort());
    assert.equal(row.metrics?.medianCpuTime, source.median_cpu_ms);
    assert.equal(row.metrics?.weights_mb, source.weights_mb);
    assert.equal(row.metrics?.camera_photo, source.slice_fpr_pct.camera_photo);
    assert.equal(row.metrics?.ai_recall_pct, source.ai_recall_pct);
    assert.equal(row.metrics?.ai_provider_attribution_pct, source.provider_attribution_pct);
    assert.equal(row.metrics?.native_ai_precision_pct, source.native_ai.precision_pct);
    assert.equal(row.metrics?.arena_ai_provider_attribution_when_classified_pct, source.arena_ai.provider_attribution_when_classified_pct);
  }
});

test('partial results, malformed settings, inconsistent counts and missing measures fail the whole read', () => {
  type Input = ReturnType<typeof fixture>;
  const cases: [string, (d: Input, r: Input['results'][number]) => void][] = [
    ['wrong number of rows', d => d.results.pop()],
    ['wrong dataset size', d => d.native_ai_count++],
    ['duplicate detector', (d, r) => r.model_id = d.results[3].model_id],
    ['empty license', (_, r) => r.license = '  '],
    ['invalid revision', (_, r) => r.revision = 'main'],
    ['missing second revision', d => d.results[0].revision = 'a'.repeat(10)],
    ['fractional false positive', (_, r) => r.non_ai_fp = 0.5],
    ['wrong rate scale', (_, r) => r.non_ai_fpr_pct /= 100],
    ['missing slice', (_, r) => Reflect.deleteProperty(r.slice_fpr_pct, 'ui_screenshot')],
    ['impossible split', (_, r) => { r.slice_fpr_pct.camera_photo = 1; r.slice_fpr_pct.ui_screenshot = 1; }],
    ['wrong slice sum', (_, r) => r.slice_fpr_pct.camera_photo += 2],
    ['wrong denominator', (_, r) => r.arena_ai.total++],
    ['detection sum', (_, r) => r.ai_tp++],
    ['provider count', (_, r) => r.native_ai.per_provider.dummy.count--],
    ['provider detection', (_, r) => r.per_provider.dummy.detected_ai--],
    ['provider matches', (_, r) => r.arena_ai.per_provider.dummy.exact_provider++],
    ['recall', (_, r) => r.ai_recall_pct += 0.1],
    ['precision', (_, r) => r.native_ai.precision_pct = 100],
    ['conditional attribution', (_, r) => r.provider_attribution_when_classified_pct = r.provider_attribution_pct],
    ['missing CPU time', (_, r) => Reflect.deleteProperty(r, 'median_cpu_ms')],
    ['nonpositive weight size', (_, r) => r.weights_mb = 0],
  ];
  for (const [name, change] of cases) {
    const data = fixture();
    change(data, data.results[2]);
    assert.throws(() => readDetectorResults(JSON.stringify(data)), /AI image detector results/, name);
  }
});

test('only a pinned public aggregate can reach the parser and the field watch', async t => {
  const root = 'https://huggingface.co/spaces/wiltodelta/ai-image-detector-leaderboard/';
  const file = '57d692ac45ae051c1856e795920ed4d72fef6a6a/data/leaderboard.json';
  assert.equal(board.url, root + 'blob/' + file);
  assert.equal(fixedSource(board.benchmark, board), 'report');
  const calls: string[] = [];
  const observe = () => calls.push('field watch');
  bodyHooks.push(observe);
  t.after(() => { bodyHooks.splice(bodyHooks.indexOf(observe), 1); });
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    calls.push(url);
    assert.equal(init.credentials, 'omit');
    return new Response(JSON.stringify(fixture()));
  });
  await assert.rejects(board.fetch(), /pinned aggregate changed/);
  assert.deepEqual(calls, [root + 'resolve/' + file]);
});
