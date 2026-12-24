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
    noMediumModels: ['Kimi K3.1 Pro', 'DeepSeek V4.1 Flash-1017', 'DeepSeek V4.1 Flash-1214', 'GLM 5.3 Flash', 'Qwen4-35B-A3B'],
    noMediumNote: 'No medium reasoning level: ran at high.',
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
  const baseline = Array.from({ length: 31 }, (_, i) =>
    ({ ...run(i), scaffold: 'mini-swe-agent', cost_per_task: 0.123456 }));
  const products = Array.from({ length: 43 }, (_, i) =>
    ({ ...run(i), scaffold: 'Test product', total_cost_usd: 21, cost_tasks_reported: 246 }));
  const sheets = Array.from({ length: 29 }, (_, i) =>
    ({ ...run(i), scaffold: 'Claude Code', organization: 'Test', minutes_per_task: 1,
      addon: undefined as boolean | undefined, cost_per_task: 0.2317 as number | undefined }));
  for (const [i, model] of edition.noMediumModels.entries()) {
    Object.assign(products[i + 5], { model, scaffold: 'Claude Code' });
    sheets[i + 5].model = model;
  }
  Object.assign(products[10], { model: 'HY4', scaffold: 'Claude Code', effort: 'high' });
  Object.assign(products[11], { ...products[10], date: '2026-12-03' });
  Object.assign(products[12], { model: 'HY4 Flash', scaffold: 'Claude Code', effort: 'high' });
  Object.assign(products[13], { model: 'Ergo 1.0', scaffold: 'Claude Code', effort: 'max' });
  Object.assign(products[14], { model: 'Mistral Large 4.0', scaffold: 'Mistral Vibe', effort: 'high' });
  const archive = [...structuredClone(sheets),
    ...['HY4', 'HY4 Flash', 'Ergo 1.0'].map(model => ({ ...structuredClone(sheets[0]), model }))];
  const feeds: Record<string, unknown> = {
    'leaderboards.json': [edition], [edition.file]: baseline, [edition.additionalFile]: products, [edition.sheetsFile]: sheets,
  };
  return { edition, baseline, products, sheets, archive, read: () => verifiedRows(async <T>(url: string) =>
    (url === board.sources!.sheetsDecember18.feed ? archive : feeds[url.split('/').pop()!]) as T) };
}

test('SpreadsheetBench 2 Verified keeps zeroes, run identities and distinct cost denominators', async () => {
  const { products, read } = fixture();
  products[1].model = products[0].model;
  products[1].effort = 'high';
  const rows = await read();
  assert.equal(rows.length, 106);
  assert.equal(rows[0].score, 0);
  assert.equal(rows[0].metrics?.meanCostPerTaskUsd, 0.123456);
  assert.equal(rows[31].cost, undefined);
  assert.equal(rows[31].metrics?.totalCostUsd, 21);
  assert.equal(rows[31].metrics?.costTasksReported, 246);
  assert.equal(rows[32].setting, 'high');
  products[1].effort = products[0].effort;
  await assert.rejects(read, /published twice/);
});

test('SpreadsheetBench 2 Verified rejects another edition, a short feed and inconsistent pass counts', async () => {
  const a = fixture();
  a.edition.tasks = 321;
  await assert.rejects(a.read, /321 tasks/);
  const b = fixture();
  b.products.pop();
  await assert.rejects(b.read, /42 rows/);
  const c = fixture();
  c.baseline[0].passed = 1;
  await assert.rejects(c.read, /category pass counts/);
});

test('SpreadsheetBench 2 Verified separates two graders on the same model, product and effort', async () => {
  const { products, sheets, archive, read } = fixture();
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
  archive.splice(0, 3, ...structuredClone(sheets.slice(0, 3)));
  const rows = await read();
  assert.equal(rows[31].setting, 'medium');
  assert.equal(rows[74].setting, 'medium · Google Sheets');
  assert.equal(rows[74].preserveScorePrecision, true);
  assert.equal(rows[74].score, 70.4453);
  assert.equal(rows[74].metrics!.sheetsCostPerTaskUsd, 0.2317);
  assert.equal(rows[75].cost, undefined);
  assert.equal(rows[33].harness, 'Gemini Agent');
  assert.equal(rows[76].harness, rows[33].harness);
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


test('SpreadsheetBench keeps actual high distinct from a high run requested as medium', async () => {
  const f = fixture();
  Object.assign(f.products[16], { ...f.products[5], effort: 'high' });
  const rows = await f.read();
  const kimi = rows.filter(r => r.model === 'Kimi K3.1 Pro');
  assert.deepEqual(kimi.map(r => r.setting), ['high (medium requested)', 'high', 'high (medium requested) · Google Sheets']);
  assert.equal(rows.filter(r => r.setting?.includes('medium requested')).length, 10);
  const hy4 = rows.filter(r => r.model === 'HY4' && !r.source);
  assert.deepEqual(hy4.map(r => [r.setting, r.date]), [['high', undefined], ['high · 2026-12-03', '2026-12-03']]);
  const old = rows.filter(r => r.source);
  assert.deepEqual(old.map(r => r.model), ['HY4', 'HY4 Flash', 'Ergo 1.0']);
  assert.ok(old.every(r => r.setting === 'medium · Google Sheets' && r.source === 'sheetsDecember18'));
  assert.equal(board.sources!.sheetsDecember18.published, undefined);
  assert.match(board.sources!.sheetsDecember18.feed, /1a255087d39c9d57157c220a212be49264b6c8ae/);
});

test('SpreadsheetBench rejects changed effort annotations, ambiguous dates and missing relabeled runs', async () => {
  const f = fixture();
  f.edition.noMediumNote = 'Run at medium';
  await assert.rejects(f.read, /exceptions changed/);
  const g = fixture();
  g.edition.noMediumModels[0] = g.edition.noMediumModels[1];
  await assert.rejects(g.read, /exceptions changed/);
  const h = fixture();
  h.products[5].effort = 'high';
  await assert.rejects(h.read, /missing annotated/);
  const i = fixture();
  Object.assign(i.products[11], { date: '2026-12-04' });
  await assert.rejects(i.read, /unexpected dated/);
  const j = fixture();
  Object.assign(j.products[11], { date: undefined });
  await assert.rejects(j.read, /revised Excel effort/);
  const k = fixture();
  k.products[13].effort = 'medium';
  await assert.rejects(k.read, /revised Excel effort/);
});

test('SpreadsheetBench independently checks live and archived Sheets coverage', async () => {
  const a = fixture();
  a.archive.pop();
  await assert.rejects(a.read, /earlier Google Sheets roster/);
  const b = fixture();
  b.sheets[0].model = 'Replacement';
  await assert.rejects(b.read, /lost a Google Sheets run/);
  const c = fixture();
  c.archive[31].model = 'Replacement';
  await assert.rejects(c.read, /three archived/);
  const d = fixture();
  d.sheets.push(d.archive[30]);
  await assert.rejects(d.read, /published twice/);
  const e = fixture();
  e.sheets[0].cost_per_task = 0.1;
  await assert.rejects(e.read, /changed or lost/);
  const f = fixture();
  f.archive[31].passed = 42;
  await assert.rejects(f.read, /category pass counts/);
});
