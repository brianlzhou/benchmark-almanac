import test from 'node:test';
import assert from 'node:assert/strict';
import board, { spatialRows } from '../../leaderboards/spatial-coding-first-exam.ts';

const page = '12 configurations on 120 scenes, each reconstructed from one uncalibrated RGB image. ' +
  '50% to geometry. Semantics and appearance each receive 25%. averaging datasets equally. ' +
  '<div class="report-result"><div><strong>GPT-6.3 Astra [Max] · 90.12 / 100</strong></div></div>';
const labels = [
  ['astra63_max', 'GPT-6.3 Astra Max', 'Max'], ['astra_max', 'GPT-6 Astra Max', 'Max'],
  ['astra', 'GPT-6 Astra', 'High'], ['claude', 'Claude Opus 5.5', 'High'], ['opus5', 'Claude Opus 5', 'High'],
  ['kimi', 'Kimi K3.1 Pro', 'Max'], ['hy4', 'HY4', 'High'], ['qwen', 'Qwen3.8 Flash', 'XHigh'],
  ['qwen_max', 'Qwen3.8 Max', 'High'], ['deepseek', 'DeepSeek-V4.1 Flash', 'High'],
  ['glm','GLM-5.3 Flash','Max'], ['sol','GPT-5.6 Sol','High'],
];
function fixture() {
  const models = labels.map(([id, name, effort]) => ({ id, name, effort }));
  const datasets = Object.fromEntries(Object.entries(board.parts).map(([id, part]) => [id, part.name]));
  const raw = Object.fromEntries(Object.keys(board.stats).filter(k => !k.endsWith('Usd')).map(k => [k, 0.6]));
  const rows = (n: number) => models.map(({ id }, i) => ({
    model_id: id, complete: true, expected: n, scored: n,
    // Distinct sentinels catch accidental recomputation and selection of a different scope.
    metrics: { ...raw, overall: n === 120 ? 90.123456789 - i : 38 + i, cost_usd: 1, cost_high_usd: id === 'deepseek' ? 2 : 1 },
  }));
  const parts: Record<string, ReturnType<typeof rows>> = Object.fromEntries(Object.keys(datasets).map(k => [k, rows(20).reverse()]));
  return { models, datasets, metrics:[{ key:'overall', name:'Overall', unit:'/100', direction:'↑', aggregation:'composite' }],
    aggregates:{ final:{ all:Object.assign(parts, { all:rows(120) }), common:{ all:rows(20) } }, round8:{ all:{ all:rows(20) } } } };
}
type Fixture = ReturnType<typeof fixture>;
const encode = (f: Fixture) => 'const benchmark = ' + JSON.stringify(f) + ';\n';
test('Spatial preserves the final Overall, dataset IDs, configurations and price ranges', () => {
  const f = fixture();
  f.models.reverse();
  const rows = spatialRows(page, encode(f));
  assert.equal(rows.length, 12);
  assert.equal(rows[0].score, 90.123456789);
  assert.equal(rows[0].metrics?.KITTI, 38);
  assert.deepEqual(rows.filter(r => r.model === 'GPT-6 Astra').map(r => r.setting), ['Max effort','High effort']);
  assert.equal(rows[8].model, 'Qwen3.8 Max');
  assert.equal(rows[9].cost, undefined);
  assert.equal(rows[9].metrics?.offPeakUsd, 1);
  assert.equal(rows[9].metrics?.peakUsd, 2);
});
const bad: Record<string, (f: Fixture) => void> = {
  incomplete: f => { f.aggregates.final.all.all[0].complete = false; },
  count: f => { f.aggregates.final.all.all[1].scored = 119; },
  duplicate: f => { f.aggregates.final.all.all[1].model_id = 'astra63_max'; },
  missing: f => { f.aggregates.final.all.all.pop(); },
  effort: f => { f.models[1].effort = 'High'; },
  name: f => { f.models[8].name = 'Qwen3.8 Max (0902)'; },
  direction: f => { f.metrics[0].direction = '↓'; },
  dataset: f => { f.datasets.KITTI = 'Other'; },
  part: f => { f.aggregates.final.all.KITTI[2].expected = 50; },
  scale: f => { f.aggregates.final.all.all[3].metrics.overall = 101; },
  type: f => { Object.assign(f.aggregates.final.all.all[1].metrics, { overall: '45' }); },
  fraction: f => { Object.assign(f.aggregates.final.all.all[1].metrics, { miou: 80 }); },
  price: f => { f.aggregates.final.all.all[9].metrics.cost_high_usd = 0; },
};
for (const [why, change] of Object.entries(bad)) test('Spatial rejects ' + why, () => {
  const f = fixture();
  change(f);
  assert.throws(() => spatialRows(page, encode(f)), /Spatial Coding First Exam/);
});
test('Spatial rejects a different headline and any executable suffix', () => {
  const data = encode(fixture());
  assert.throws(() => spatialRows(page.replace('90.12','75.00'), data), /headline/);
  assert.throws(() => spatialRows(page.replace('50%','60%'), data), /protocol/);
  assert.throws(() => spatialRows(page, data + 'more();'), /wrapper/);
});
