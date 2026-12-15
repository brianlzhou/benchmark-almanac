import assert from 'node:assert/strict';
import test from 'node:test';
import board, { verifiedRows } from '../../leaderboards/spreadsheetbench-2-verified.ts';

function fixture() {
  const categories = { Debugging: 'Debugging', 'Financial model': 'Financial model', Template: 'Template' };
  const edition = {
    id: 'v2-verified', label: 'V2 Verified', tasks: 247, categories,
    file: 'leaderboard-v2-verified.json', additionalFile: 'leaderboard-v2-verified-additional.json',
    categoryTasks: { Debugging: 99, 'Financial model': 67, Template: 81 },
    fixedEffortModels: ['MiMo V2.6 Flash'],
    chartNotes: {
      cost: board.stats!.meanCostPerTaskUsd.note, comparison: board.stats!.originalAt50.note,
      taskLimits: board.chart!.note,
    },
  };
  const run = (i: number) => ({
    model: 'Test model ' + i, effort: 'medium', score: 0, passed: 0,
    subscores: { Debugging: 0, 'Financial model': 0, Template: 0 },
    passed_by_category: { Debugging: 0, 'Financial model': 0, Template: 0 },
  });
  const baseline = Array.from({ length: 29 }, (_, i) =>
    ({ ...run(i), scaffold: 'mini-swe-agent', cost_per_task: 0.123456 }));
  const products = Array.from({ length: 40 }, (_, i) =>
    ({ ...run(i), scaffold: 'Test product', total_cost_usd: 21, cost_tasks_reported: 246 }));
  const feeds: Record<string, unknown> = {
    'leaderboards.json': [edition], [edition.file]: baseline, [edition.additionalFile]: products,
  };
  return { edition, baseline, products, read: () => verifiedRows(async <T>(url: string) => feeds[url.split('/').pop()!] as T) };
}

test('SpreadsheetBench 2 Verified keeps zeroes, run identities and distinct cost denominators', async () => {
  const { products, read } = fixture();
  products[1].model = products[0].model;
  products[1].effort = 'high';
  const rows = await read();
  assert.equal(rows.length, 69);
  assert.equal(rows[0].score, 0);
  assert.equal(rows[0].metrics?.meanCostPerTaskUsd, 0.123456);
  assert.equal(rows[29].cost, undefined);
  assert.equal(rows[29].metrics?.totalCostUsd, 21);
  assert.equal(rows[29].metrics?.costTasksReported, 246);
  assert.equal(rows[30].setting, 'high');
  products[1].effort = products[0].effort;
  await assert.rejects(read, /published twice/);
});

test('SpreadsheetBench 2 Verified rejects another edition, a short feed and inconsistent pass counts', async () => {
  const a = fixture();
  a.edition.tasks = 321;
  await assert.rejects(a.read, /321 tasks/);
  const b = fixture();
  b.products.pop();
  await assert.rejects(b.read, /39 rows/);
  const c = fixture();
  c.baseline[0].passed = 1;
  await assert.rejects(c.read, /category pass counts/);
});
