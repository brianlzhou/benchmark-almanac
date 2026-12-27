import assert from 'node:assert/strict';
import test from 'node:test';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';
import board, { readPatchArena } from '../../leaderboards/swe-bench-arena.ts';

function table(title: string, columns: string, values: string[]) {
  const row = (v: string, cell: string) =>
    '<tr>' + v.split('|').map(x => '<' + cell + '>' + x + '</' + cell + '>').join('') + '</tr>';
  return '<h2>' + title + '</h2><div aria-label="' + title + '"><table>' +
    row(columns, 'th') + values.map(v => row(v, 'td')).join('') + '</table></div>';
}
const systems = [
  'Agent + Model A|1000.0|2|0|0|100.0%|2',
  'Agent B|333.3|1|1|1|33.3%|3',
  'Human|45.5|1|3|18|4.5%|22',
  ...Array.from({ length: 17 }, (_, i) => 'System ' + i + '|0.0|0|0|1|0.0%|1'),
];
const page = '<h1>SWE-Bench-Arena Leaderboard</h1>The rankings use the win rates from these comparisons.' +
  table('Overall Rankings', 'Model|Rating|Wins|Losses|Ties|Win Rate|Total Comparisons', systems) +
  table('Model Pairing Consistency', 'Model Pair|Total Comparisons|Most Common Outcome|Consistency', [
    'Agent + Model A vs Human|2|Agent + Model A|100.0%',
    'Agent B vs Human|3|Tie|33.3%',
  ]) + '<h2>Recent Comparisons</h2>';
const read = (html: string) => readPatchArena(html, '2026-12-27');

test('blind patch comparisons never give an agent score to a model or a person', () => {
  assert.equal(board.aliasesOnly, true);
  assert.equal(board.retainParticipants, true);
  assert.equal(board.harnesses, 'system');
  const { rows, tables } = read(page);
  assert.equal(rows.length, 19);
  assert.equal(rows.filter(r => r.score === 0).length, 17);
  assert.ok(rows.every(r => r.model === r.harness && r.model !== 'Human'));
  assert.deepEqual(rows[1], {
    model: 'Agent B', harness: 'Agent B', score: 333.3,
    metrics: { wins: 1, losses: 1, ties: 1, winRate: 33.3, comparisons: 3 },
  });
  checkMeasureTables(tables, new Set([board.benchmark]), new Set());
  const [humans, repeated] = tables['swe-bench-arena'];
  assert.deepEqual(humans.rows, [{ label: 'Human', values: [45.5, 1, 3, 18, 4.5, 22] }]);
  assert.ok([humans, repeated].every(t => t.descriptive && t.columns.every(c => c.kind === 'stat')));
  assert.deepEqual(repeated.rows[1], { label: 'Agent B vs Human', setting: 'Most common outcome · Tie', values: [3, 33.3] });
  assert.deepEqual(read(page + table('Overall Rankings', 'Model|Rating', ['Other|500'])), { rows, tables });
});

test('rejects different headings, vote accounting, totals, identities and scales', () => {
  for (const [from, to] of [
    ['Overall Rankings</h2>', 'Per Task</h2>'], ['aria-label="Overall Rankings"', 'aria-label="Subset"'],
    ['win rates', 'Elo'], ['>Rating<', '>Elo<'], ['Win Rate', 'Pass Rate'], ['Human</td>', 'Panel</td>'],
    ['System 1</td>', 'System 2</td>'], ['System 0</td>', 'Random</td>'],
    ['333.3', '333.4'], ['33.3%', '50.0%'], ['>45.5<', '>45.5 points<'], ['>18<', '>17<'],
    ['>22<', '>22.0<'], ['>2</td>', '>2.5</td>'], ['Recent Comparisons', 'Other'],
    ['>0.0</td><td>0</td><td>0</td><td>1<', '>0.0</td><td>0</td><td>1</td><td>0<'],
  ]) {
    assert.ok(page.includes(from), from);
    assert.throws(() => read(page.replace(from, to)), /Review SWE-Bench Arena/, from);
  }
});

test('requires distinct published pairings, possible outcomes and matching counts', () => {
  for (const [from, to] of [
    ['Model Pairing Consistency</h2>', 'Pairings</h2>'], ['Most Common Outcome', 'Last Outcome'],
    ['Agent B vs Human', 'Agent B vs Unknown'], ['Agent B vs Human', 'Human vs Agent + Model A'],
    ['Agent B vs Human', 'Agent B vs Agent B'], ['>Tie<', '>Agent C<'],
    ['>Tie</td><td>33.3%', '>Tie</td><td>100.0%'], ['>Tie</td><td>33.3%', '>Tie</td><td>33.8%'],
    ['Human</td><td>3</td><td>Tie', 'Human</td><td>6</td><td>Tie'],
  ]) {
    assert.ok(page.includes(from), from);
    assert.throws(() => read(page.replace(from, to)), /Review SWE-Bench Arena/, from);
  }
});
