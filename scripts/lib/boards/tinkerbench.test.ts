import { strict as assert } from 'node:assert';
import test from 'node:test';
import board, { tinkerRows } from '../../leaderboards/tinkerbench.ts';
import type { MeasureTable } from '../../../src/lib/measure-tables.ts';

function fixture() {
  const names = Object.keys(board.aliases!);
  const labels = names.map(n => n.replace(' Flash 1214', ' Flash') + ' 31.4');
  const scores = '<figure id="tinkerbench-score-bars"><div aria-label="Bar chart of trainer models ranked by TinkerBench score: ' +
    labels.join(', ') + '."></div></figure>';
  const costs = '<figure id="tinkerbench-cost"><div aria-label="TinkerBench score against mean Tinker plus agent inference cost per run: ' +
    labels.map(name => name + ' at $25').join('; ') + '."></div>' +
    '<div aria-label="TinkerBench score against mean Tinker cost per run: ' +
    labels.map(name => name + ' at $20').join('; ') + '."></div></figure>';
  const headers = ['Trainer model', 'Pareto lift (/100)', 'Performance gain', 'Cost reduction', 'Tinker $', 'Inference $', 'Avg completion time'];
  const expanded = '<figure id="tinkerbench-leaderboard"><table><tr>' + headers.map(v => '<th>' + v + '</th>').join('') +
    '</tr>' + names.map(name => '<tr><th><span>' + name + '<span class="tinkerbench-harness">Codex 0.163.0</span></span></th>' +
      '<td>31.4</td><td>+1.2</td><td>10×</td><td>$20</td><td>$4</td><td>1.0 hrs</td></tr>').join('') + '</table></figure>';
  const html = '<p>TinkerBench contains 20 tasks. TinkerBench runs without internet access.</p><p>average Pareto lift over 3 independent runs with $250 in Tinker budget</p>' + scores + expanded + costs;
  const studies = ['trainer-harness-launch', 'combined-agent-cost'].map((key, i): MeasureTable => ({
    key, title: key, source: board.url, locator: key, retrieved: '2026-12-24', condition: 'fixture', columns: [],
    rows: names.map(label => ({ label, model: board.aliases![label], harnessId: 'codex', setting: 'Codex 0.163.0',
      values: i ? [25] : [31.4, 1.2, 10, 20, 4, 1] })).reverse(),
  }));
  return { html, studies };
}

test('TinkerBench keeps each trainer with its agent and uses the published total before component rounding', () => {
  const { html, studies } = fixture();
  const rows = tinkerRows(html, studies);
  assert.equal(rows.length, 13);
  assert.equal(board.harnesses, 'system');
  assert.equal(board.reference, undefined);
  assert.equal(board.costPer, 'run');
  assert.equal(rows[0].score, 31.4);
  assert.equal(rows[0].cost, 25);
  assert.equal(rows[0].harness, 'Codex 0.163.0');
  assert.equal(rows[0].trials, 3);
  assert.equal(rows[0].date, undefined);
  assert.deepEqual(rows[0].metrics, { tinkerSpend: 20, agentInference: 4, completionHours: 1 });
});

test('TinkerBench rejects changes to any panel, protocol, trainer, version or cost', () => {
  const { html, studies } = fixture();
  for (const page of [
    html.replace('at $20', 'at $18'), html.replace('20 tasks', '4 tasks'), html.replace('without internet', 'with internet'),
    html.replace('3 independent', '2 independent'), html.replace('$250', '$1000'),
    html.replace('31.4', '31.5'), html.replace('Codex 0.163.0', 'Codex 0.164.0'),
    html.replace('>31.4<', '>30.4<'), html.replace('10×', '11×'), html.replace('at $25', 'at $24'),
    html.replace('Inference $', 'Total $'), html.replace('>Fable 5.2<', '>Haiku 5.5<'),
    html.replace('tinkerbench-leaderboard', 'tinkerbench-budget'), html + html,
  ]) assert.throws(() => tinkerRows(page, studies), /Review/);
  studies[1].rows[0].values.push(25);
  assert.throws(() => tinkerRows(html, studies), /column count/);
  studies[1].rows[0].values.pop();
  studies[0].rows.pop();
  assert.throws(() => tinkerRows(html, studies), /Review/);
});

test('TinkerBench rejects the same incorrect harness link in both source tables', () => {
  const { html, studies } = fixture();
  for (const study of studies) study.rows[0].harnessId = 'opencode';
  assert.throws(() => tinkerRows(html, studies), /Review/);
});
