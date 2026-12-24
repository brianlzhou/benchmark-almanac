import test from 'node:test';
import assert from 'node:assert/strict';
import { newMeasureTier, tierLiteral, tierRows } from './new-measure-tiers.ts';

function fixture(tier: 'large' | 'frontier') {
  const large = tier === 'large';
  const keys = large ? ['deepswe', 'alignment', 'jobbench', 'tau2', 'cybergym']
    : ['terminalBench', 'terminalBenchScience', 'jobbench', 'cybergym', 'alignment'];
  const scores = Object.fromEntries(keys.map((k, i) => [k, i * 25]));
  return {
    tier, slug: 'open-weight-' + tier, version: 'v1',
    runId: large ? 'large-20261217' : 'frontier-20261221',
    generatedAt: large ? '2026-12-18T03:20:07Z' : '2026-12-23T13:48:11Z',
    overallFormula: keys.map(k => '0.20 * ' + k).join(' + '),
    entries: Object.keys(newMeasureTier(tier).aliases!).map((name, i) => ({
      name, reasoningPolicy: large ? 'high' : 'max', license: 'MIT', releaseDate: '2026-11-20',
      hfUrl: 'https://huggingface.co/lab/model-' + i, paramsTotalB: large ? 125.09 : 151.47,
      contextLength: 100000, paramsActiveB: i === 0 ? null : 10, overall: 50,
      listPriceInPerM: 0.2, listPriceOutPerM: 0.9,
      scores: {
        ...scores, jobbenchGraded: 65,
        ...(large
          ? { deepsweGraded: 113, deepswePassed: 1, deepswePassAt1: 0.88,
            deepsweContextOverflowCount: 3, deepsweInWindowCount: 110,
            tau2Domains: { airline: 95.86, retail: 64.1, telecom: 43.29 } }
          : { jobbenchBands: { under50: 3, from50to79: 32, from80to99: 29, full: 1 } }),
      },
    })),
  };
}

for (const tier of ['large', 'frontier'] as const) {
  const large = tier === 'large';
  test('New Measure ' + tier + ' keeps the published total and its own five components', () => {
    const data = fixture(tier);
    const board = newMeasureTier(tier);
    const rows = tierRows(tier, JSON.stringify(data));
    assert.equal(board.benchmark, 'new-measure-open-weight-index-' + tier);
    assert.equal(rows.length, large ? 6 : 8);
    assert.equal(new Set(Object.values(board.aliases!)).size, rows.length);
    assert.equal(rows[0].setting, large ? 'high' : 'max');
    assert.equal(rows[0].score, 50);
    assert.equal(rows[0].metrics?.[large ? 'deepswe' : 'terminalBench'], 0);
    assert.equal(rows[0].metrics?.[large ? 'airline' : 'inputPrice'], large ? 95.86 : 0.2);
    assert.equal(rows[0].metrics?.total, large ? 125.09 : 151.47);
    assert.equal(rows[0].metrics?.active, undefined);
    assert.equal(rows[1].metrics?.active, 10);
    assert.equal(rows[1].reportedRelease, '2026-11-20');
    assert.deepEqual(Object.keys(rows[1].metrics!).sort(), [...board.exactMetrics!].sort());
  });

  test('New Measure ' + tier + ' stops on changes to the release, rows, range or denominator', () => {
    const data = fixture(tier);
    const first = data.entries[0];
    const read = (patch: object) => tierRows(tier, JSON.stringify({ ...data, ...patch }));
    for (const patch of [
      { tier: 'small' }, { version: 'v2' }, { runId: 'different' }, { overallFormula: 'mean' },
      { entries: data.entries.slice(1) }, { entries: [first, ...data.entries.slice(0, -1)] },
    ]) assert.throws(() => read(patch), /review/);
    for (const patch of [
      { name: 'replacement' }, { hfUrl: 'https://example.com' }, { reasoningPolicy: 'auto' },
      { paramsTotalB: large ? 50 : 150 }, { paramsActiveB: -1 }, { overall: 50.01 },
      { scores: { ...first.scores, jobbenchGraded: 66 } },
      { scores: { ...first.scores, jobbench: null } },
      { scores: { ...first.scores, ...(large ? { deepswePassAt1: 1 } :
        { jobbenchBands: { under50: 3, from50to79: 32, from80to99: 29, full: 0 } }) } },
    ]) assert.throws(() => read({ entries: [{ ...first, ...patch }, ...data.entries.slice(1)] }), /review/);
  });

  test('New Measure ' + tier + ' rejects missing, modified and duplicate page data without running page code', () => {
    const raw = JSON.stringify({ slug: 'open-weight-' + tier, label: "model's" }).replace("'", "\\'");
    const literal = "JSON.parse('" + raw + "')";
    assert.throws(() => tierLiteral('', tier), /data/);
    assert.throws(() => tierLiteral(literal, tier), /release/);
    assert.throws(() => tierLiteral(literal + literal, tier), /data/);
  });
}
