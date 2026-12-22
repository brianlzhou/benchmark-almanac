import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mriBench } from '../../leaderboards/mribench.ts';
import liveGene, { liveGeneBench } from '../../leaderboards/livegenebench.ts';
import miaoda, { miaodaBench } from '../../leaderboards/miaodabench.ts';
import modal, { modalBench } from '../../leaderboards/modal-bench.ts';
import program, { programBenchPro } from '../../leaderboards/programbench-pro.ts';

function mriRelease() {
  return {
    schemaVersion: 1, resultVersion: 'v1', canonicalUrl: 'https://benchmarks.bio/mribench',
    scoreDefinition: '0–100 percentage scale using Current V1 evaluation set (50 evaluations)',
    benchmark: { id: 'mribench', label: 'MRIBench', evalCount: 50, v1Only: true,
      scoreScope: { label: 'Current V1 evaluation set', evaluationCount: 50 } },
    results: Array.from({ length: 30 }, (_, i) => ({
      id: 'row-' + i, rank: i + 1, model: 'Test ' + (i % 22) + (i % 22 === 0 ? '*' : ''),
      modelVariant: i % 22 === 0 ? 'LSVP' : null, harness: i < 22 ? 'Pi' : 'Claude Code',
      scorePct: 29 - i, avgTokens: 300, avgTurns: 3, avgCost: 1.2345,
    })),
  };
}

test('MRIBench retains zero, usage precision, the reference run and the variant on both harnesses', () => {
  const rows = mriBench(mriRelease());
  assert.equal(rows.length, 30);
  assert.equal(rows[29].score, 0);
  assert.equal(rows[0].cost, 1.2345);
  assert.equal(rows[0].metrics?.totalTokens, 300);
  assert.deepEqual([rows[0], rows[22]].map(r => [r.model, r.setting, r.harness]),
    [['Test 0', 'LSVP', 'Pi'], ['Test 0', 'LSVP', 'Claude Code']]);
});

test('MRIBench rejects a new denominator, unit, incomplete reference set and duplicate configurations', () => {
  const d = mriRelease();
  assert.throws(() => mriBench({ ...d, benchmark: { ...d.benchmark, evalCount: 49 } }), /edition/);
  assert.throws(() => mriBench({ ...d, scoreDefinition: '0–1' }), /edition/);
  const missing = mriRelease();
  missing.results[29].model = 'Different model';
  assert.throws(() => mriBench(missing), /reference/);
  const duplicate = mriRelease();
  duplicate.results[22].harness = 'Pi';
  assert.throws(() => mriBench(duplicate), /configuration/);
  const mislabeled = mriRelease();
  mislabeled.results[0].modelVariant = null;
  assert.throws(() => mriBench(mislabeled), /configuration/);
});

test('the published coding comparisons keep systems, reference runners and costs distinct', () => {
  assert.equal(modal.harnesses, 'system');
  assert.equal(Object.keys(modal.parts ?? {}).length, 16);
  assert.equal(modal.stats?.estimatedDevCost.unit, 'usd');
  assert.deepEqual(program.reference, ['Codex CLI', 'Claude Code']);
  assert.equal(Object.keys(program.parts ?? {}).length, 5);
  assert.deepEqual(miaoda.reference, ['Code Arena']);
  assert.equal(miaoda.aliases?.['Qwen3.8-Max'], 'qwen3-8-max-0902');
  assert.equal(liveGene.harnesses, 'system');
  assert.equal(liveGene.stats?.studyLow.unit, 'score');
  assert.equal(liveGene.stats?.passRate.unit, '%');
});

test('the readers reject missing comparison sources instead of returning empty snapshots', () => {
  assert.throws(() => modalBench('<table></table>', ''), /Modal-Bench/);
  assert.throws(() => programBenchPro('<table></table>'), /ProgramBench Pro/);
  assert.throws(() => miaodaBench('<table></table>'));
  assert.throws(() => liveGeneBench('<table></table>'), /LiveGeneBench/);
});
