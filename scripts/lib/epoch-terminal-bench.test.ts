import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { EpochRow } from './epoch-provenance.ts';
import { terminalName, terminalFile, terminalCopy, terminalExpected, retainsTerminal, type TerminalShard } from './epoch-terminal-bench.ts';

const header = { benchmark: terminalName, source_file: terminalFile, score_column: 'Accuracy mean', scale: '1.0' };
const url = 'https://www.tbench.ai/leaderboard/terminal-bench/';
const v2 = 'terminal-bench-2-0', v1 = 'terminal-bench';
const raw = { id: 'sample', 'Run date': '2025-08-07', Created: '2025-08-07', Source: url + '2.0',
  Agent: 'OpenHands', 'Accuracy mean': '0.098876', 'Model version': 'gpt-5-nano' };
const copy: EpochRow = [v2, 'gpt-5-nano', 'unknown thinking', 'OpenHands', 9.89, '2025-08-07', null, 'board', url + '2.0'];
function firstEdition(row: EpochRow): EpochRow {
  const result: EpochRow = [...row];
  result[0] = v1;
  return result;
}
const prior = firstEdition(copy);
const shard: TerminalShard = { rows: [[v2, 'gpt-5-nano', 'agent 0.60.0, API', 'OpenHands', 9.8876, '2025-08-07']] };

test('Terminal-Bench uses the source edition even when both dates predate 2.0', () => {
  assert.deepEqual(terminalCopy(raw, copy, shard), copy);
  assert.equal(retainsTerminal([prior], [copy], shard), true);
  assert.equal(retainsTerminal([prior], [copy], { rows: [] }), false);
  assert.equal(retainsTerminal([prior], [copy], { rows: [...shard.rows, ...shard.rows] }), false);
  const first: EpochRow = [...copy];
  first[8] = url + '1.0';
  assert.equal(terminalCopy({ ...raw, Source: '', 'Source Link': first[8], 'Run date': '2026-02-01' }, first, shard)?.[0], v1);
  assert.equal(retainsTerminal([firstEdition(first)], [copy], shard), false);
});

test('Terminal-Bench rejects contradictory editions, unreviewed feeds and partial runs', () => {
  assert.equal(terminalExpected(header, [raw]), 1);
  for (const changed of [{ scale: '100' }, { source_file: 'other.csv' }, { benchmark: 'Other' }, { score_column: 'Accuracy SE' }])
    assert.equal(terminalExpected({ ...header, ...changed }, [raw]), 0);
  const invalid: Record<string, string>[] = [{ Source: url + '2.1' }, { Notes: 'v1' }, { 'Source link': url + '1.0' }, { 'Accuracy mean': '' },
    { 'Model version': '' }, { Agent: '' }, { id: '' }, { 'Accuracy mean': '1.01' }, { 'Accuracy mean': 'NaN' }];
  for (const changed of invalid)
    assert.equal(terminalExpected(header, [{ ...raw, ...changed }]), 0);
  assert.equal(terminalExpected(header, [raw, raw]), 0);
  assert.equal(retainsTerminal([copy], [], shard), false);
  assert.equal(retainsTerminal([copy], [copy, copy], shard), false);
  const changed: EpochRow = [...copy];
  changed[4] = 10;
  assert.equal(retainsTerminal([copy], [changed], shard), false);
  assert.equal(retainsTerminal([copy], [changed, copy], shard), true);
});

test('Blank sources retain only earlier observations with unknown provenance', () => {
  const unknown: EpochRow = [...copy];
  unknown[7] = 'unknown';
  unknown[8] = null;
  const row = { ...raw, Source: '' };
  assert.equal(terminalCopy(row, copy, shard), undefined);
  assert.deepEqual(terminalCopy(row, unknown, shard), unknown);
  assert.equal(retainsTerminal([unknown], [unknown, copy], shard), true);
  assert.equal(retainsTerminal([copy], [copy, unknown], shard), false);
  assert.equal(retainsTerminal([unknown], [copy], shard), false);
});

test('Only the reviewed multi-model Warp entry can lack a model version', () => {
  const warp = { ...raw, id: 'recfdpeJOkmpBb3Fx', 'Model version': '', 'Model Org': 'Multiple',
    Agent: 'Warp', 'Accuracy mean': '0.612', Source: 'Terminal-Bench v2 Leaderboard', 'Source Link': url + '2.0' };
  assert.equal(terminalExpected(header, [raw, warp]), 1);
  assert.equal(terminalExpected(header, [raw, { ...warp, 'Accuracy mean': '0.611' }]), 0);
});

test('Only the two verified Kimi K2 copies use September 5, without changing the July publisher date', () => {
  for (const [id, agent, value, score] of [
    ['recE77NwwL0EUyZ8C', 'Terminus 2', '0.277902621723', 27.79],
    ['recrMHVuQYDBd8BrS', 'OpenHands', '0.267415730337', 26.74],
  ] as const) {
    const input = { ...raw, id, Agent: agent, 'Accuracy mean': value, 'Model version': 'Kimi-K2-Instruct', 'Run date': '2025-07-11' };
    const july: EpochRow = [v2, 'kimi-k2-jul-2025', null, agent, score, '2025-07-12', null, 'board', url + '2.0'];
    const sep: EpochRow = [v2, 'kimi-k2-sep-2025', null, agent, score, '2025-09-05', null, 'board', url + '2.0'];
    const direct: TerminalShard = { rows: [[v2, sep[1], 'API', agent, score, sep[5]]] };
    assert.deepEqual(terminalCopy(input, july, direct), sep);
    assert.equal(input['Run date'], '2025-07-11');
    assert.equal(terminalCopy(input, july, shard), undefined);
    assert.equal(terminalCopy({ ...input, 'Accuracy mean': '0.1' }, july, direct), undefined);
    assert.equal(terminalCopy({ ...input, 'Model version': 'Kimi-K2-Thinking' }, july, direct), undefined);
    assert.deepEqual(terminalCopy({ ...input, id: 'different' }, july, direct), july);
    assert.equal(retainsTerminal([firstEdition(july)], [sep], direct), true);
    assert.equal(retainsTerminal([sep], [sep], direct), true);
    assert.equal(retainsTerminal([sep], [july], direct), false);
  }
});
