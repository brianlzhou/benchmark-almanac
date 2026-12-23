import test from 'node:test';
import assert from 'node:assert/strict';
import after, { afterSWE } from '../../leaderboards/afterswe.ts';
import business, { business104 } from '../../leaderboards/business-bench-104.ts';
import { dataPath, readJson } from '../util.ts';
import { fixedSource } from '../../../src/lib/fixed-sources.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';

test('AfterSWE keeps all reference systems and the four paper units', () => {
  const study = readJson<MeasureTables>(dataPath('measure-tables.json')).afterswe[0];
  const rows = study.rows.map(r => {
    const [s, d, c, p] = r.values as number[];
    return [r.label, s.toFixed(1), d.toFixed(1) + '%', c.toFixed(2), p.toFixed(1) + '%'].join(' ');
  });
  const pages = Array<string>(10).fill('');
  pages[2] = '40 requests with five independent attempts per request';
  pages[3] = 'mean score over all 200 runs, with equal weight for each task, reported on a 0–100 scale.';
  pages[4] = ['System Score Delivery Changes per run Probe changed', ...rows,
    'Table 1: Reference results on AfterSWE. All columns use 200 runs per system.'].join('\n');
  pages[9] = ['The reference runs allow network access and the agents’ own web tools.', ...study.rows.map(r => r.setting)].join('\n');
  const paper = pages.join('\f');
  assert.equal(fixedSource(after.benchmark, after), 'paper');
  assert.equal(after.harnesses, 'system');
  assert.equal(rows.length, 8);
  assert.deepEqual(afterSWE(paper).map(r => [r.model, r.harness, r.trials, r.score, r.metrics?.delivery, r.metrics?.changes, r.metrics?.probeChanged]),
    study.rows.map(r => [r.label, r.setting, 200, ...r.values]));
  for (const [a, b] of [
    ['200 runs per system', '40 runs per system'], ['40 requests', '48 requests'], ['network access', 'no network access'],
    ['Codex CLI 0.163.0', 'Codex CLI 1.0.0'], [rows[0], ''], [rows[1], rows[0]], [rows[7], rows[7] + ' ' + rows[0]],
    ['97.0%', '970%'], ['97.0%', '97.0'], ['65.9', '0.659'], ['Table 1:', 'Table 2:'],
  ]) {
    const changed = paper.replaceAll(a, b);
    assert.notEqual(changed, paper);
    assert.throws(() => afterSWE(changed));
  }
});

test('Business Bench fixes the study and all eleven independently published groups', () => {
  assert.equal(fixedSource(business.benchmark, business), 'report');
  assert.equal(business.costPer, 'run');
  assert.equal(business.static, 'paper');
  assert.equal(business.retainDatedRuns, true);
  assert.equal(Object.keys(business.parts).length, 11);
  assert.equal(business.parts.accounting.group, 'Process');
  assert.equal(business.parts.reports.group, 'Category');
  assert.equal(business.stats.median.unit, 'seconds');
  assert.equal(business.stats.costPerPass.unit, 'usd');
  assert.equal(business.stats.reports_spend.unit, 'usd');
  assert.throws(() => business104('<div data-views="[]"></div>'));
  assert.throws(() => business104('1 model · 1 task'));
});
