import assert from 'node:assert/strict';
import test from 'node:test';
import eda from '../../leaderboards/agenteda-bench.ts';
import pcb from '../../leaderboards/pcba-bench.ts';
import { tables } from '../html.ts';
import { electronicsRows } from './sii-electronics.ts';

function fixture(page: 'eda' | 'pcb', name: string, total: number, metrics: string, lost: string) {
  const [primary, losses] = tables('<table><tr><th>#</th></tr><tr><td>1</td><th><span class="model">' +
    name + '</span></th><td><span style="--w:' + total + '.00%"></span>' + total + '</td>' +
    metrics.split(' ').map(val => '<td>' + val + '</td>').join('') + '</tr></table>' +
    '<table><tr><th>Group</th></tr><tr><th>All</th><td>' + lost + '</td></tr></table>');
  return () => page === 'eda'
    ? electronicsRows(page, { 'Claude Fable 5.2': ['claude-fable-5-2', 'Claude Code',
        'medium effort · 59 Harbor results and 41 earlier results'] }, primary, losses)
    : electronicsRows(page, { 'Gemini 4 Neon': ['gemini-4-neon', 'Antigravity CLI',
        'xhigh effort · 1.6.4', 0.73, 0.50] }, primary, losses);
}

test('EDA keeps the workflow exception, partial credit and omitted families distinct', () => {
  assert.deepEqual(fixture('eda', 'Claude Fable 5.2†', 65, '96% 26 15 9', '35')(), [{
    model: 'Claude Fable 5.2', score: 65, harness: 'Claude Code', trials: 1,
    setting: 'medium effort · 59 Harbor results and 41 earlier results',
    metrics: { mean: 96, chip: 26, generators: 15, libraries: 9 },
  }]);
  assert.throws(fixture('eda', 'Claude Fable 5.2†', 65, '96% 22 15 9', '35'), /EDA groups/);
  assert.throws(fixture('eda', 'Claude Fable 5.2†', 65, '96% 26 15 9', '34'), /loss total/);
});
test('PCBA retains both paper means and counts the overlapping core only as a part', () => {
  assert.deepEqual(fixture('pcb', 'Gemini 4 Neon', 56, '19 19 18 10', '27% 44 lost')(), [{
    model: 'Gemini 4 Neon', score: 56, harness: 'Antigravity CLI', setting: 'xhigh effort · 1.6.4', trials: 1,
    metrics: { brief: 19, add: 19, change: 18, core: 10, mean: 0.73, coremean: 0.50 },
  }]);
  assert.throws(fixture('pcb', 'Gemini 4 Neon', 56, '19 20 18 10', '27% 44 lost'), /PCBA groups/);
  assert.throws(fixture('pcb', 'Gemini 4 Neon', 56, '19 19 18 10', '27% 43 lost'), /loss total/);
  assert.throws(fixture('pcb', 'Gemini 4', 56, '19 19 18 10', '27% 44 lost'), /identity/);
});
test('each reader only recognizes the exact reviewed snapshots', () => {
  const key = 'DeepSeek v4.1 Flash ';
  assert.equal(eda.aliases?.[key + '1017'], 'deepseek-v4-1-flash-1017');
  assert.equal(eda.aliases?.[key + '1214'], 'deepseek-v4-1-flash-1214');
  assert.equal(pcb.aliases?.[key + '1017'], undefined);
  assert.equal(pcb.aliases?.[key + '1214'], 'deepseek-v4-1-flash-1214');
});
for (const board of [eda, pcb]) {
  test(board.benchmark + ' treats a revised edition as a review, including coherent totals', async t => {
    assert.equal(board.static, 'paper');
    assert.equal(board.aliasesOnly, true);
    assert.equal(board.harnesses, 'system');
    const report = '<section id="leaderboard"><table><tr><td>75</td></tr></table></section>' +
      '<table><tr><td>25</td></tr></table><section id="tasks">';
    t.mock.method(globalThis, 'fetch', async () => new Response(report, { headers: { 'content-type': 'text/html' } }));
    await assert.rejects(board.fetch(), /review changed/);
  });
  test(board.benchmark + ' rejects incomplete reports', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response('<table></table>', { headers: { 'content-type': 'text/html' } }));
    await assert.rejects(board.fetch(), /aggregate sections/);
  });
}
