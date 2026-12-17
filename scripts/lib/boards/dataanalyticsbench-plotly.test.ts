import assert from 'node:assert/strict';
import { test } from 'node:test';
import board from '../../leaderboards/dataanalyticsbench-plotly.ts';
import { makeResolver } from '../models.ts';

const header = '<section><p><strong>Model</strong></p><p>Released</p><p>Score</p>' +
  '<p>Cost per run (median per question)</p><p>Tokens (whole exam)</p><p>Median / mean time per question</p><p>Total time</p>';
const records = Array.from({ length: 71 }, (_, i) =>
  [i === 0 ? 'Hy4 flash†' : i === 1 ? 'Step 5‡' : 'Model ' + i, i ? 'Feb 29, 2024' : 'Nov 16, 2026',
    '39/43 (A-)', i ? '$0.30' : '$0.13 ($0.002)', '15.2M', '29 s / 44 s', '33 min']
    .map(v => '<p>' + v + '</p>').join(''));
const article = header + records.join('') + '</section>';

test('Plotly keeps the release day in every time zone and distinguishes both costs and weight markers', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(article));
  const saved = process.env.TZ;
  try {
    for (const zone of ['Asia/Tokyo', 'UTC', 'America/Los_Angeles']) {
      process.env.TZ = zone;
      const rows = await board.fetch();
      assert.equal(rows.length, 71);
      const [flash, announced] = rows;
      assert.equal(makeResolver(board.aliases)(flash.model)?.id, 'tencent-hy4-flash');
      assert.equal(flash.reportedRelease, '2026-11-16');
      assert.equal(flash.date, undefined);
      assert.equal(flash.cost, 0.13);
      assert.equal(flash.metrics?.medianQuestionCost, 0.002);
      assert.equal(flash.open, true);
      assert.equal(announced.model, 'Step 5');
      assert.equal(announced.open, undefined);
      assert.equal(announced.reportedRelease, '2024-02-29');
      assert.equal(announced.metrics?.medianQuestionCost, undefined);
    }
  } finally {
    if (saved === undefined) delete process.env.TZ;
    else process.env.TZ = saved;
  }
});

test('Plotly rejects shifted tables, impossible dates and incorrect denominators', async t => {
  let source = article;
  t.mock.method(globalThis, 'fetch', async () => new Response(source));
  for (const [a, b] of [
    ['Released', 'Run date'], ['Feb 29, 2024', 'Feb 29, 2025'], ['Nov 16', 'Bad 16'], ['39/43', '39/45'],
    ['39/43', '44/43'], ['$0.002', 'unknown'], ['Model 3<', 'Model 2<'], [records[70], ''], ['<p>33 min</p>', ''],
  ]) {
    source = article.replace(a, b);
    await assert.rejects(board.fetch(), /DataAnalyticsBench/);
  }
});
