import test from 'node:test';
import assert from 'node:assert/strict';
import { localDecisionRows } from '../../leaderboards/local-ai-decision-suite.ts';

function fixture() {
  const tests = {
    evalsafe_onet: { n: 6582, accuracyByKind: { score: 52, noul: 43, choice: 49 } },
    when2call: { n: 3423 },
    rewardbench2: { n: 1763, macroAccuracy: 72, accuracyBySubset: { Factuality: 40, Focus: 56, Math: 49, 'Precise IF': 33, Safety: 65 } },
    judgebench: {
      n: 620, strictAccuracy: 60, averagedAccuracy: 70, symmetryRate: 88,
      accuracyByDomain: { Coding: 60, Knowledge: 50, Math: 66, Reasoning: 55 },
    },
    hle_multichoice: { n: 509, nonHallucinationRate: 98 },
  };
  const evals = Object.fromEntries(Object.entries(tests).map(([name, spec]) =>
    [name, { ...spec, decisionScore: name === 'hle_multichoice' ? 12 : 80, accuracy: 72, brier: 0.12, ece: 0.02, errors: 0 }]));
  const byEval = Object.fromEntries(Object.keys(tests).map(key => [key, {
    nTimed: 100, medianMs: 500, p90Ms: 800, meanMs: 578, decisionsPerSec: 2, peakVramGb: 12, avgPowerW: 50,
    medianEnergyJ: 25, p90EnergyJ: 49,
  }]));
  const byConfig = ['gb10_121', 'rtxpro6000_96'].map((hardwareKey, i) => ({
    hardwareKey, backend: 'Runtime A', quantization: 'FP8', batchSize: 1, measuredAt: '2026-12-13T00:00:00Z',
    vramMetric: i ? 'nvml_device_delta_gb' : 'unified_meminfo_delta_gb', energyMetric: 'nvml_cumulative_mj_per_decision',
    protocolVersion: 'v2.1-vllm-nocache-3x', loadTimeS: 4, baseVramGb: 6, peakVramGb: 12,
    medianLatencyMs: i ? 500 : 1050, p90LatencyMs: 1300, decisionsPerSec: i ? 2 : 0.95,
    avgPowerW: 50, medianEnergyJ: i ? 25 : 20, idlePowerW: 10, byEval,
  }));
  const model = {
    id: 'example-fp8', displayName: 'Example (FP8)', provider: 'Lab', parameterCountB: 5,
    license: 'MIT', quantization: 'FP8', quality: { publicDecisionIndex: 80, publicBrier: 0.12, evals }, byConfig,
  };
  const artifact = {
    version: '1.1.0', methodology: {
      publicTaskCount: 13517, formula: '50 × (1 + Accuracy − Brier)',
      notes: 'Default index weights EvalSafe, When2Call, RewardBench 2, and JudgeBench at 25% each (HLE-MC at 0%)',
    },
    models: [model, { ...model, displayName: 'Other variant', id: 'example-unselected' }],
  };
  const row = (cells: string[]) => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
  const header = row(['Model', 'Decision Index', 'EvalSafe', 'When2Call', 'RB2', 'JudgeBench', 'DGX Spark', 'RTX PRO 6000']);
  const visible = row(['Example (FP8) Frontier Lab · FP8', '80.00', '80', '80', '80', '80', '1.05s 20 J', '500 ms 25 J']);
  const html = (body = visible) => '<table>' + header + body + '</table><script>self.__next_f.push([1,' +
    JSON.stringify(JSON.stringify({ artifact })) + '])</script>';
  return { html, visible, model, artifact };
}

test('local.ai matches the displayed precision and device, excluding HLE from the four-part index', () => {
  const { html, model } = fixture();
  model.byConfig.reverse();
  const rows = localDecisionRows(html());
  assert.equal(rows.length, 1);
  assert.equal(rows[0].score, 80);
  assert.equal(rows[0].metrics?.hle_multichoice, 12);
  assert.equal(rows[0].metrics?.SparkmedianLatencyMs, 1050);
  assert.equal(rows[0].metrics?.RTXmedianEnergyJ, 25);
  assert.equal(rows[0].metrics?.RTXhttpLoopbackMs, undefined);
});

test('local.ai rejects protocol, index, identity and denominator drift', () => {
  const { html, model, visible, artifact } = fixture();
  assert.throws(() => localDecisionRows(html(visible + visible)), /duplicate/);
  assert.throws(() => localDecisionRows(html().replace('500 ms 25 J', '500 ms 20 J')), /device totals/);
  assert.throws(() => localDecisionRows(html().replace('FP8) Frontier', 'BF16) Frontier')), /variant/);
  assert.throws(() => localDecisionRows(html().replace('80.00', '90.00')), /displayed index/);
  assert.throws(() => localDecisionRows(html().replace('HLE-MC at 0%', 'HLE-MC at 20%')), /index definition/);
  model.byConfig[0].batchSize = 2;
  assert.throws(() => localDecisionRows(html()), /protocol/);
  model.byConfig[0].batchSize = 1;
  model.quality.evals.judgebench.n = 1240;
  assert.throws(() => localDecisionRows(html()), /judgebench scope/);
  artifact.models.push(model);
  assert.throws(() => localDecisionRows(html()), /variant/);
});
