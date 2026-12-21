import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';
import { cmdId, cmdRun, cmdTables } from './cmdbench.ts';

const saved = (JSON.parse(readFileSync(new URL('../../../data/measure-tables.json', import.meta.url), 'utf8')) as MeasureTables)[cmdId];
const indexed = { id: '00eeb954-fa47-4a11-abea-8d2ae5b98447', benchmark: 'lava-lamp', version: 'v1', episode: null,
  agent: 'claude-code', path: 'runs/00eeb954-fa47-4a11-abea-8d2ae5b98447/run.json' };
const display = { name: 'Claude Opus 5.5', search: 'claude opus 5.5 anthropic claude code claude-opus-5-5 high',
  harness: 'claude-code', cohort: '3', effort: 'high', verdict: 'works', time: '827791', tokens: '80909' };
const run = {
  id: indexed.id, status: 'completed', terminalReason: 'completed', works: true, harnessMode: 'runner',
  startedAt: '2026-10-28T09:25:04.342+02:00', endedAt: '2026-10-28T09:39:51.013+02:00',
  verification: { completed: true, benchmarkEligible: true }, metrics: [], experiment: { kind: 'single', episode: null },
  agent: { slug: 'claude-code', model: 'claude-opus-5-5', effort: 'high', serviceTier: null,
    harnessVersion: '2.1.312 (Claude Code)', inputTransport: 'prompt-only' },
  benchmarkIdentity: { benchmark: 'lava-lamp', version: 'v1', contractVersion: 1, deadlineMs: 3600000,
    promptSha256: '41373a84940d431918ef0e93e9325d0d5f1e69b3300d30825166abeac9ff2a47' },
  revision: 1, revisions: [{ revision: 1, works: true }],
  checks: ['artifact-integrity', 'visible-render', 'autonomous-motion', 'power-control', 'mobile-overflow',
    'frame-performance', 'browser-errors', 'external-requests'].map((id, i) =>
    ({ id, blocker: i < 3 || i > 5, passed: i !== 3 })),
  telemetry: { generationMs: 827791, actualChargeUsd: null, apiEquivalentUsd: null,
    outputTokensPerSecond: null, tokensComplete: true, firstContentMs: null, detected: { requests: 22 }, tools: null,
    tokens: Object.fromEntries(['output', 'input', 'uncachedInput', 'cacheRead', 'cacheWrite', 'reasoning'].map(k =>
      [k, k === 'output' ? { kind: 'reported', value: 80909 } : { kind: 'unavailable', value: null }])) },
};
const read = (r: object, entry = display) => cmdRun(JSON.stringify(r), indexed, entry, '', '2026-12-21', () => 'claude-opus-5-5');

test('Lava lamp distinguishes a failed advisory check from a failed build and preserves missing telemetry', () => {
  const result = read(run);
  assert.equal(result.set, 3);
  assert.equal(result.limit, 60);
  assert.equal(result.row.harnessId, 'claude-code');
  assert.deepEqual(result.row.values.slice(0, 10), [1, 7, 827791, null, null, 80909, 1, 1, 1, 0]);
  const failed = structuredClone(run);
  failed.works = failed.revisions[0].works = failed.checks[0].passed = false;
  assert.deepEqual(read(failed, { ...display, verdict: 'fails' }).row.values.slice(0, 2), [0, 6]);
});

test('Lava lamp rejects drift in the prompt, check rules, completion, deadline, agent, set and telemetry', () => {
  for (const mutate of [
    (r: typeof run) => r.benchmarkIdentity.promptSha256 = 'other',
    (r: typeof run) => r.benchmarkIdentity.deadlineMs = 600000,
    (r: typeof run) => r.verification.completed = false,
    (r: typeof run) => r.agent.effort = 'low',
    (r: typeof run) => r.checks[0].passed = false,
    (r: typeof run) => r.checks[3].blocker = true,
    (r: typeof run) => r.checks.pop(),
    (r: typeof run) => r.telemetry.generationMs = -1,
    (r: typeof run) => r.revisions[0].works = false,
  ]) {
    const r = structuredClone(run);
    mutate(r);
    assert.throws(() => read(r), /CmdBench/);
  }
  assert.throws(() => read({ ...run, promptAddition: {} }), /prompt addition/);
  assert.throws(() => read(run, { ...display, cohort: 'other' }), /configuration/);
  assert.throws(() => read(run, { ...display, tokens: '1' }), /ledger/);
});

test('Lava lamp never follows a changed feed path', async () => {
  const requests: string[] = [];
  await assert.rejects(cmdTables(async url => {
    requests.push(url);
    return JSON.stringify({ publicDataVersion: 1, contractVersion: 2, benchmarks: [
      { id: 'lava-lamp', version: 'v1', contractVersion: 1, path: 'https://example.org/benchmark.json' },
    ] });
  }, () => undefined, '2026-12-21', saved), /index/);
  assert.deepEqual(requests, ['https://cmdbench.com/index.json']);
});

test('Lava lamp retains failed runs, time limits, repeated attempts and the additional workspace instruction', () => {
  const rows = saved.flatMap(t => t.rows);
  assert.ok(rows.length >= 140);
  assert.equal(new Set(rows.map(r => r.setting?.split(' · ').at(-1)?.split(' ')[0])).size, rows.length);
  assert.ok(rows.filter(r => r.values[0] === 0).length >= 7);
  assert.ok(rows.filter(r => r.values[0] && r.values[1]! < 8).length >= 11);
  assert.ok(rows.filter(r => r.setting?.includes('time limit reached')).length >= 2);
  assert.ok(rows.filter(r => r.setting?.includes('partial tokens')).length >= 6);
  assert.ok(rows.filter(r => r.label === 'Inkling 2 Mini' && r.setting?.includes('medium effort')).length >= 10);
  assert.equal(rows.find(r => r.label === 'SubQ Savant 1.4')?.model, 'subq-savant-1-4');
  assert.ok(saved.find(t => t.key === 'set-4-workspace')!.rows.filter(r => r.label === 'Gemini Helium').length >= 4);
});
