import { strict as assert } from 'node:assert';
import test from 'node:test';
import board, { seeRows } from '../../leaderboards/see2work.ts';

function fixture() {
  const domainOrder = Object.keys(board.parts!).map(id => ({ id }));
  const models = Object.entries(board.aliases!).map(([name, key], i) => {
    const [harnessId, harness] = i < 2 ? ['codex-cli', 'Codex CLI'] : i < 5 ? ['claude-code', 'Claude Code'] : ['opencode', 'OpenCode'];
    return { name, id: key.replace(/^claude-/, ''), harnessId, harness, reasoningSetting: 'default',
      rpr: 68.9, allPassPercent: 11.7, allPassCount: 14, domainRpr: Object.fromEntries(domainOrder.map(({ id }, j) => [id, i + j])) };
  });
  const percent = { unit: 'percent', higherIsBetter: true };
  return {
    schema: 'see2work.leaderboard', schemaVersion: 1, benchmark: 'See2Work',
    scope: { taskCount: 120, allPassDenominator: 120, configurationCount: 9, reasoningSetting: 'default' },
    source: { document: 'https://arxiv.org/pdf/2612.39200', table: 'Table 2', tablePage: 6, allPassCountsPage: 7 },
    metrics: [{ id: 'rpr', field: 'rpr', ...percent }, { id: 'domainRpr', field: 'domainRpr', ...percent },
      { id: 'allPass', field: 'allPassPercent', countField: 'allPassCount', denominator: 120, ...percent }],
    domainOrder, models,
  };
}

test('See2Work keeps rubric rates, task counts and domains with their model and harness', () => {
  const f = fixture();
  f.models.reverse();
  f.domainOrder.reverse();
  const rows = seeRows(f);
  assert.equal(board.harnesses, 'system');
  assert.equal(rows.length, 9);
  assert.equal(board.aliases![rows[2].model], 'claude-opus-5-5');
  assert.equal(rows[2].harness, 'Claude Code');
  assert.equal(rows[2].score, 68.9);
  assert.equal(rows[2].metrics?.allPass, 11.7);
  assert.equal(rows[2].metrics?.tasksPassed, 14);
  assert.equal(rows[0].metrics?.media, 0);
  assert.equal(rows[8].metrics?.product, 16);
});

test('See2Work rejects another edition, ambiguous labels, changed units, partial rows and invalid rates', () => {
  const f = fixture();
  for (const patch of [
    { schemaVersion: 2 }, { source: { ...f.source, table: 'Table 3' } }, { scope: { ...f.scope, taskCount: 100 } },
    { metrics: f.metrics.map(m => ({ ...m, unit: 'fraction' })) }, { domainOrder: f.domainOrder.slice(1) },
    { models: f.models.slice(1) }, { models: [f.models[1], ...f.models.slice(1)] },
  ]) assert.throws(() => seeRows({ ...f, ...patch }), /Review See2Work/);
  for (const patch of [
    { name: 'GPT-6' }, { harnessId: 'opencode' }, { harness: 'OpenCode' }, { reasoningSetting: 'high' },
    { rpr: null }, { rpr: '67.1' }, { rpr: 101 }, { allPassCount: 14.1 }, { allPassPercent: 14 },
    { domainRpr: {} }, { domainRpr: { ...f.models[0].domainRpr, media: -1 } },
  ]) assert.throws(() => seeRows({ ...f, models: [{ ...f.models[0], ...patch }, ...f.models.slice(1)] }), /Review See2Work/);
});
