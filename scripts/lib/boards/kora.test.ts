import { test } from 'node:test';
import assert from 'node:assert/strict';
import v2, { koraRows } from '../../leaderboards/kora.ts';
import v3 from '../../leaderboards/kora-v3.ts';

function page(edition: 2 | 3) {
  const n = edition === 2 ? 42 : 45;
  const rows = Array.from({ length: n }, (_, i) =>
    `model:$R[1]={kind:"api",id:"m${i}",maker:$R[2]={name:"Example"},name:"Model ${i}",type:"Reasoning (High)",license:"mit"},` +
    `audience:"default",completedAt:$R[3]=new Date("2026-10-01T05:00:00Z"),scorePercent:${i}.25,`,
  );
  return `<span>V${edition} · June 2026</span>Show all ${n} models${rows.join('')}`;
}

test('KORA readers stay on their edition even when the default leaderboard changes', () => {
  assert.equal(v2.url, 'https://korabench.ai/v2/leaderboard');
  assert.equal(v3.url, 'https://korabench.ai/v3/leaderboard');
  assert.equal(koraRows(page(2), 2).length, 42);
  assert.deepEqual(koraRows(page(3), 3)[44], {
    model: 'Model 44', score: 44.25, date: '2026-10-01', setting: 'high', open: true, license: 'mit',
  });
  assert.throws(() => koraRows(page(3), 2), /edition/);
  assert.throws(() => koraRows(page(2), 3), /edition/);
});

test('KORA refuses a missing, duplicate or out-of-range result', () => {
  const html = page(3);
  assert.throws(() => koraRows(html.replace('45 models', '46 models'), 3), /Incomplete/);
  assert.throws(() => koraRows(html.replace('id:"m1"', 'id:"m2"'), 3), /Incomplete/);
  for (const value of ['', 'scorePercent:1,scorePercent:2,', 'scorePercent:101,', 'scorePercent:-1,']) {
    assert.throws(() => koraRows(html.replace('scorePercent:1.25,', value), 3), /Invalid KORA result for m1/);
  }
});
