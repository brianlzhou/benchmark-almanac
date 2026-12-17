import assert from 'node:assert/strict';
import test from 'node:test';
import board, { verifiedRows } from '../../leaderboards/spreadsheetbench-2-verified.ts';

function fixture() {
  const categories = { Debugging: 'Debugging', 'Financial model': 'Financial model', Template: 'Template' };
  const edition = {
    id: 'v2-verified', label: 'V2 Verified', tasks: 247, categories,
    file: 'leaderboard-v2-verified.json', additionalFile: 'leaderboard-v2-verified-additional.json',
    sheetsFile: 'leaderboard-v2-verified-sheets.json',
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
  const sheets = Array.from({ length: 30 }, (_, i) =>
    ({ ...run(i), scaffold: 'Claude Code', organization: 'Test', minutes_per_task: 1,
      addon: undefined as boolean | undefined, cost_per_task: 0.2317 as number | undefined }));
  const feeds: Record<string, unknown> = {
    'leaderboards.json': [edition], [edition.file]: baseline, [edition.additionalFile]: products, [edition.sheetsFile]: sheets,
  };
  return { edition, baseline, products, sheets, read: () => verifiedRows(async <T>(url: string) => feeds[url.split('/').pop()!] as T) };
}

test('SpreadsheetBench 2 Verified keeps zeroes, run identities and distinct cost denominators', async () => {
  const { products, read } = fixture();
  products[1].model = products[0].model;
  products[1].effort = 'high';
  const rows = await read();
  assert.equal(rows.length, 99);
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

test('SpreadsheetBench 2 Verified separates two graders on the same model, product and effort', async () => {
  const { products, sheets, read } = fixture();
  products[0].scaffold = 'Claude Code';
  products[2].scaffold = 'Gemini agent';
  sheets[2].scaffold = 'Gemini agent';
  sheets[2].addon = true;
  sheets[1].scaffold = 'Claude add-on';
  sheets[1].addon = true;
  sheets[1].cost_per_task = undefined;
  Object.assign(sheets[0], { score: 70.4453, passed: 174,
    subscores: { Debugging: 72.7273, 'Financial model': 74.6269, Template: 64.1975 },
    passed_by_category: { Debugging: 72, 'Financial model': 50, Template: 52 } });
  const rows = await read();
  assert.equal(rows[29].setting, 'medium');
  assert.equal(rows[69].setting, 'medium · Google Sheets');
  assert.equal(rows[69].preserveScorePrecision, true);
  assert.equal(rows[69].score, 70.4453);
  assert.equal(rows[69].metrics!.sheetsCostPerTaskUsd, 0.2317);
  assert.equal(rows[70].cost, undefined);
  assert.equal(rows[31].harness, 'Gemini Agent');
  assert.equal(rows[71].harness, rows[31].harness);
  sheets[0].score = 70.4454;
  await assert.rejects(read, /four-decimal/);
});

test('SpreadsheetBench 2 Verified stops on drift or loss of the Google Sheets edition', async () => {
  const a = fixture();
  a.edition.sheetsFile = 'elsewhere';
  await assert.rejects(a.read, /different files/);
  const b = fixture();
  b.sheets.pop();
  await assert.rejects(b.read, /feed is short/);
  const c = fixture();
  c.sheets[0].effort = 'high';
  await assert.rejects(c.read, /changed product or effort/);
  const d = fixture();
  d.sheets[0].addon = true;
  await assert.rejects(d.read, /changed product or effort/);
  const e = fixture();
  e.sheets[0].cost_per_task = undefined;
  await assert.rejects(e.read, /pricing/);
  const f = fixture();
  f.sheets[1].model = f.sheets[0].model;
  await assert.rejects(f.read, /published twice/);
});
