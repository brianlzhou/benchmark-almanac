import assert from 'node:assert/strict';
import test from 'node:test';
import board, { readRoboCasa } from '../../leaderboards/robocasa365.ts';

const standard = '<td class="rc-lb-type-cell">VLA</td><td class="rc-lb-submitter-cell">Lab</td>';
const agent = '<td class="rc-lb-agent-cell"><span class="rc-lb-agent-name">GPT-6-Astra</span>' +
  '<span class="rc-lb-policy-meta">medium</span></td><td class="rc-lb-type-cell">Agent + WAM</td>';
const cells = '<td>65.2</td><td>87.3%</td><td>65.4%</td><td>40.0%</td><td>✓</td>';
function policy(name: string, day: string) {
  return '<td>1</td><td><span aria-hidden="true">Icon</span><a href="https://github.com/robocasa-benchmark/leaderboard/blob/main/submissions_md/' +
    name + '_' + day + '.md">' + name + '</a>';
}
const columns = (a: string, b: string) => '<span data-show-for="standard">' + a + '</span><span data-show-for="agentic" hidden>' + b + '</span>';
function table(dual: boolean) {
  const header = ['Rank', 'Model', ...(dual ? [columns('Type', 'Agent'), columns('Submitter', 'Type')] : ['Type', 'Submitter']),
    'Overall', 'Atomic-Seen', 'Composite-Seen', 'Composite-Unseen', 'Open Source'];
  const count = (name: string) => '<button data-value="' + name + '"><span class="rc-lb-filter__count">1</span></button>';
  return (dual ? count('standard') + count('agentic') : '') + '<table><tr><th>' + header.join('</th><th>') + '</th></tr>' +
    '<tr data-type="standard">' + policy('Example', '2026-04-02') + '</td>' + standard + cells + '</tr>' +
    (dual ? '<tr data-type="agentic">' + policy('Policy', '2026_11_04') + '<span class="rc-lb-policy-meta">Team</span></td>' +
      agent + cells + '</tr>' : '') + '</table>';
}
test('RoboCasa reads both layouts, keeping the policy, agent, effort, submitter and all splits', () => {
  const [first, second] = readRoboCasa(table(true));
  assert.deepEqual(readRoboCasa(table(false)), [first]);
  assert.equal(board.harnesses, 'system');
  assert.deepEqual([first.model, first.setting, first.submitter, first.date], ['Example', 'type VLA', 'Lab', '2026-04-02']);
  assert.deepEqual([second.model, second.harness, second.submitter, second.setting, second.date],
    ['Policy', 'GPT-6-Astra', 'Team', 'type Agent + WAM, medium', '2026-11-04']);
  assert.equal(second.score, 65.2);
  assert.equal(second.open, true);
  assert.deepEqual(second.metrics, { 'Atomic-Seen': 87.3, 'Composite-Seen': 65.4, 'Composite-Unseen': 40 });
});

test('RoboCasa rejects ambiguous columns, shifted rows and partial measurements', () => {
  for (const [old, next] of [
    ['data-show-for="agentic"', 'hidden'], ['>Submitter<', '>Owner<'], ['>Team<', '><'], ['>medium<', '><'],
    ['rc-lb-agent-cell', 'rc-lb-type-cell'], ['data-type="agentic"', 'data-type="standard"'],
    ['>VLA<', '>undefined<'], ['>87.3%<', '>—<'], ['>40.0%<', '>101%<'], ['2026_11_04', '2026_11_31'],
    ['rc-lb-filter__count">1', 'rc-lb-filter__count">2'], ['<td>65.2</td>', ''], ['submissions_md/', 'notes/'],
  ]) assert.throws(() => readRoboCasa(table(true).replace(old, next)), /RoboCasa365/);
});

test('RoboCasa honors the linked evaluation dates only for the reviewed submission files', () => {
  for (const [name, suffix, expected] of [
    ['LoopWAM', '2026_10_20', '2026-10-26'],
    ['MIRA', '2026_10_28', '2026-10-26'],
    ['ly_gwm_robocasa_human300', '2026_09_20', '2026-09-24'],
  ]) {
    const page = table(false).replace('Example_2026-04-02.md', name + '_' + suffix + '.md');
    assert.equal(readRoboCasa(page)[0].date, expected);
    assert.equal(readRoboCasa(page.replace(name + '_', 'other_' + name + '_'))[0].date, suffix.replaceAll('_', '-'));
  }
});

test('RoboCasa keeps episode counts with the exact agent, run and split scores', () => {
  const page = table(true).replace('Policy_2026_11_04.md', 'TermiAgent-RSI_2026_12_06.md')
    .replace('>Policy<', '>TermiAgent-RSI<').replace('>Team<', '>TermiTech X-Lab<')
    .replace('GPT-6-Astra', 'GPT-6.3-Astra').replace('medium', 'xhigh').replace('Agent + WAM', 'Agent')
    .replaceAll(cells, '<td>93.2</td><td>94.3%</td><td>91.9%</td><td>93.3%</td><td></td>');
  const [, row] = readRoboCasa(page);
  assert.equal(row.date, '2026-12-15');
  assert.equal(row.metrics?.episodes, 1500);
  assert.equal(row.metrics?.episodesPerTask, 30);
  for (const [from, to] of [['xhigh', 'medium'], ['TermiTech X-Lab', 'Team'], ['6.3-Astra', '6.2-Astra'],
    ['93.2', '93.3'], ['94.3%', '94.4%'], ['>TermiAgent-RSI<', '>Another agent<']]) {
    assert.throws(() => readRoboCasa(page.replaceAll(from, to)), /linked evaluation protocol/);
  }
  const next = readRoboCasa(page.replace('TermiAgent-RSI_', 'New-TermiAgent-RSI_'))[1];
  assert.equal(next.date, '2026-12-06');
  assert.equal(next.metrics?.episodes, undefined);
  assert.equal(next.metrics?.episodesPerTask, undefined);
});
