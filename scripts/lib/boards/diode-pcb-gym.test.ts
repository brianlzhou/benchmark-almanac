import assert from 'node:assert/strict';
import { test } from 'node:test';
import board, {
  checkDiodeMethod, guardDiodePublic, parseDiodePublic,
} from '../../leaderboards/diode-pcb-gym.ts';
import { scoreValues } from '../score-precision.ts';

const base = {
  model: 'Synthetic Agent', effort: 'max', context: 272000, score: 35, easy: 60, medium: 20, hard: 20,
  cost: 1.234567, tokens: 2_345_678, count: 48, equivalent: true,
  sd: { score: 22.5, easy: 12, medium: 4.3, hard: 0 },
  examples: { pcie: 78.9, ddr5: 0 },
};
function page(rows: unknown[] = [base], visible = [base], mutate = (s: string) => s) {
  const flight = 'a:' + mutate(JSON.stringify(['$', 'leaderboard', null,
    { results: rows, privateBars: { Other: ['pending', 98] } }])) +
    '\nb:{"results":["$a:3:results:0"]}\n';
  const push = (s: string) => '<script>self.__next_f.push([1,' + JSON.stringify(s) + '])</script>';
  const header = ['Effort · Context', 'Score', 'Easy', 'Medium', 'Hard', 'Cost'];
  const table = visible.map(r => {
    const label = r.context === 500000 ? '500k' : r.context === 1000000 ? '1M' : '272k';
    const row = [r.effort + ' · ' + label, ...[r.score, r.easy, r.medium, r.hard].map(x => x.toFixed(1) + '%'),
      '$' + r.cost.toFixed(2)];
    return '<table aria-label="' + r.model + ' results by configuration"><tr><th>' +
      header.join('</th><th>') + '</th></tr><tr><td>' + row.join('</td><td>') + '</td></tr></table>';
  }).join('');
  return '<h2>Public leaderboard</h2>' + table + push(flight.slice(0, 61)) + push(flight.slice(61));
}

test('PCB Gym reads all public configurations across split chunks with the exact source precision', () => {
  const second = { ...base, context: 1000000, equivalent: false };
  const rows = parseDiodePublic(page([base, second], [base, second]));
  assert.equal(rows.length, 2);
  assert.equal(rows[0].score, 35);
  assert.equal(rows[0].harness, 'Pi');
  assert.equal(rows[0].trials, 3);
  assert.notEqual(rows[0].setting, rows[1].setting);
  assert.equal(rows[0].tokens, undefined);
  assert.deepEqual(scoreValues(rows[0], false), { score: 35, cost: 1.234567,
    metrics: { easy: 60, medium: 20, hard: 20, contextTokens: 272000, tokensPerAttempt: 2345678,
      scoredAttempts: 48, referenceCost: 1.234567, scoreSd: 22.5, easySd: 12, mediumSd: 4.3, hardSd: 0,
      pcieBestOf3: 78.9, ddr5BestOf3: 0 } });
  assert.equal(rows[1].metrics?.recordedCost, second.cost);
  assert.equal(rows[1].metrics?.referenceCost, undefined);
  assert.deepEqual(Object.keys(board.parts!), ['easy', 'medium', 'hard']);
  assert.equal(board.measures, undefined);
});

test('PCB Gym keeps a true zero and precision below the displayed tenth', () => {
  const tiny = { ...base, score: 0.004, easy: 0, medium: 0, hard: 0.016 };
  const zero = { ...tiny, score: 0, hard: 0, effort: 'low' };
  const rows = parseDiodePublic(page([tiny, zero], [tiny, zero]));
  assert.equal(rows[0].score, 0.004);
  assert.equal(rows[0].metrics?.hard, 0.016);
  assert.equal(rows[1].score, 0);
});

test('PCB Gym checks the published 47-attempt exception without imputing the missing result', () => {
  const item = { ...base, model: 'Grok 4.7', context: 500000, count: 47, score: 1660 / 47 };
  const [row] = parseDiodePublic(page([item], [item]));
  assert.equal(row.metrics?.scoredAttempts, 47);
  assert.equal(row.score, item.score);
  assert.equal(row.trials, undefined);
  assert.throws(() => parseDiodePublic(page([{ ...item, score: 35 }], [item])), /weighted score/);
  assert.throws(() => parseDiodePublic(page([{ ...item, count: 46 }], [item])), /attempt count/);
});

test('PCB Gym rejects incompatible fields, partial rows and changed scoring', () => {
  for (const change of [
    { model: '' }, { model: 'Bad ' }, { context: 0 }, { effort: 'unknown' }, { effort: null },
    { tokens: '5' }, { tokens: -1 }, { cost: 0 }, { cost: null }, { cost: Infinity }, { equivalent: 1 },
    { count: 47 }, { score: null }, { score: 40 }, { score: undefined }, { hard: '20' }, { easy: 101 },
    { medium: -1 }, { score: 0.35 }, { sd: { score: 0 } }, { sd: { ...base.sd, hard: null } },
    { examples: { pcb: 37 } }, { examples: { pcie: 133 } }, { newJudge: true },
  ]) assert.throws(() => parseDiodePublic(page([{ ...base, ...change }])), /review/, JSON.stringify(change));
});

test('PCB Gym rejects markup drift and duplicate configuration identities', () => {
  const valid = page();
  for (const bad of [
    '<html>blocked</html>', valid.replace('Public leaderboard', 'Private leaderboard'),
    valid.replace('35.0%', '34.9%'), valid.replace('Hard', 'Special'),
    valid.replace('max · 272k', 'low · 272k'), valid.replace('$1.23', '$1.24'),
    page([], [base]), page([base], []), page([base, base]), page([base], [base, base]),
    page([base], [base], v => v.replace('"score":35', '"score":35,"\\u0073core":35')),
    valid + valid, valid.slice(0, -25),
  ]) assert.throws(() => parseDiodePublic(bad));
});

test('PCB Gym requires every release configuration and the reviewed methodology', () => {
  const rows = parseDiodePublic(page());
  assert.throws(() => guardDiodePublic(rows), /missing release/);
  assert.throws(() => guardDiodePublic(rows.concat(rows)), /duplicate model/);
  assert.throws(() => checkDiodeMethod(page()), /public methodology/);
  assert.throws(() => checkDiodeMethod('<section id="methodology">Changed<summary>How is usage by model calculated?'), /methodology/);
  assert.throws(() => checkDiodeMethod(' '.repeat(2_000_001)), /size/);
});
