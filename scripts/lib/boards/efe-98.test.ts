import assert from 'node:assert/strict';
import test from 'node:test';
import board, { readEfe98 } from '../../leaderboards/efe-98.ts';
import { scoreValues } from '../score-precision.ts';

const retrieved = '2026-12-22';
const scope = [
  'Share of tests passed (%), one attempt per test.',
  'published per-test results on the 96 tests that could be matched',
  "The exam's ten published agents have no result of their own here.",
  "published per-suite averages (its own cost estimate and agent time, over every graded trial in all modes), weighted by EFE-98's tests per suite",
  "GPT-6.2 Astra's cost is its logged tokens at API list price",
  'Time per attempt Published or measured for 5 of 5 models. Cost per attempt Published for 5 of 5 models.',
  'Exam version ebd10b6 Mode Standard, 1 attempt',
  'ebd10b62b0f4d5c299c3249555d2746e9eb51880',
  'GPT-6.2 Astra cost $499 GPT-6.2 Astra time 7 h 54 min Set up the exam',
  'Leaderboard Entries 14 # Model Pass rate ↓ Cost / task ↓ Time / task ↓',
].join(' ');
const notes = [
  'December 11, 2026 updated the methodology',
  'Our EFE-98 runs add GPT-6.3 Astra, 85 of 98 tests on its release day, and GPT-6.2 Sol, 58 of 98 in a run from December 2.',
  'GPT-6.3 Astra passes 85 of the 98 tests, Claude Opus 5.6 74 and GPT-6.2 Sol 58, in our runs of December 11, December 21 and December 2,',
  "Claude Opus 5.6, which Anthropic released on December 21, passes 74 of EFE-98's 98 tests in our run",
  'Qwen3.8 Max, which the exam stopped listing on November 20, passes 5 of the 96 comparable tests.',
  'GPT-6.2 Astra, which passed 75 of the 98 tests',
].join(' ');

// Deliberately synthetic prices and times. Keeping the source rows and visible cells separate tests disagreement.
function entries() {
  return [
    'GPT-6.3 Astra', 'GPT-6.2 Astra', 'GPT-6.2 Sol', 'Claude Fable 5.2', 'GPT-6 Astra', 'GPT-6.1 Sol',
    'Gemini 4 Argon', 'Claude Opus 5.5', 'Kimi K3.1 Pro', 'Gemini 3.8 Flash', 'Qwen3.8 Max',
    'DeepSeek V4.1 Flash', 'GLM 5.3 Flash', 'Claude Opus 5.6',
  ].map((name, i) => ({
    name, model: name.toLowerCase().replace(/[. ]/g, '-'), logo: '/logo.png', org: 'Example',
    v: [[86.7, 76.5, 59.2][i] ?? (name === 'Qwen3.8 Max' ? 5.2 : name === 'Claude Opus 5.6' ? 75.5 : 50)],
    cost: 0.295234, time: 65.75, costEst: false, timeEst: false,
  }));
}
function page(rows = entries(), visible = rows) {
  const flight = '2b:' + JSON.stringify(['$', '$L4', null, { rows, cols: ['Pass rate'] }]);
  const cells = visible.map((row, i) => {
    const values = [String(i + 1), '<strong>' + row.name + '</strong>', row.v[0].toFixed(1),
      '$0.295' + (row.costEst ? '<span>est.</span>' : ''), '1 min 06 s' + (row.timeEst ? '<span>est.</span>' : '')];
    return '<a role="row" href="/leaderboard/models/' + row.model + '">' +
      values.map(x => '<span role="cell">' + x + '</span>').join('') + '</a>';
  });
  return scope + cells.join('') + '<script>self.__next_f.push(' + JSON.stringify([1, flight]) + ')</script>';
}
const read = (html = page(), method = notes) => readEfe98(html, method, () => undefined, retrieved);

test('EFE-98 keeps exact full counts and documented dates, including when the page reorders entries', () => {
  for (const data of [entries(), entries().reverse()]) {
    const { rows, tables } = read(page(data));
    assert.equal(rows.length, 4);
    assert.deepEqual(rows.map(r => r.metrics?.passed).sort(), [58, 74, 75, 85]);
    assert.equal(rows.find(r => r.model === 'Claude Opus 5.6')?.date, '2026-12-21');
    assert.ok(rows.every(r => r.metrics?.total === 98 && r.trials === 1 && !r.low && !r.high));
    const [astra, original, sol] = ['GPT-6.3 Astra', 'GPT-6.2 Astra', 'GPT-6.2 Sol'].map(name => rows.find(r => r.model === name)!);
    assert.deepEqual([astra.date, original.date, sol.date], ['2026-12-11', undefined, '2026-12-02']);
    assert.equal(astra.link, 'https://www.withplayground.ai/leaderboard/models/gpt-6-3-astra');
    assert.equal(scoreValues(astra, false).cost, 0.295234);
    assert.deepEqual(original.metrics, { passed: 75, total: 98, time: 65.75, runCost: 499, runMinutes: 474 });
    assert.match(board.headline!, /Four runs/);
    const [table] = tables['efe-98'];
    assert.equal(table.rows.length, 10);
    assert.ok(table.rows.every(r => r.values[1] === 96 && !r.model));
    assert.equal(table.rows.filter(r => r.values[2] === null).length, 9);
    assert.deepEqual(table.rows.find(r => r.label === 'Qwen3.8 Max')!.values, [5.2, 96, 5, 0.295234, 65.75]);
  }
});

test('EFE-98 rejects a changed denominator, release announcement used as a run date, or missing evidence', () => {
  for (const term of ['96 tests', 'one attempt per test', 'Standard, 1 attempt', 'published per-suite averages',
    'Time / task', 'logged tokens', '$499', '7 h 54 min', 'Published or measured', 'ebd10b62']) {
    assert.throws(() => read(page().replace(term, '?')), /EFE-98/, term);
  }
  for (const duration of ['0 h 00 min', '7 h 60 min', '999999999999999 h 03 min']) {
    assert.throws(() => read(page().replace('7 h 54 min', duration)), /whole-run time/);
  }
  assert.throws(() => read(page().replace('$499', '$0')), /whole-run cost/);
  for (const term of ['85 of the 98', '75 of the 98', 'Opus 5.6 74', '5 of the 96', 'Sol 58', 'December 11, 2026', 'December 2,', 'December 21 and']) {
    assert.throws(() => read(page(), notes.replace(term, 'November 18')), /EFE-98/, term);
  }
});

test('EFE-98 rejects participant, precision, unit, grade and estimate drift', () => {
  const bad: ((rows: ReturnType<typeof entries>) => void)[] = [
    rows => rows.pop(), rows => rows.push(rows[0]), rows => { rows[5] = rows[3]; },
    rows => { rows[5].name = 'Unknown'; }, rows => { rows[5].model = rows[2].model; },
    rows => { rows[0].v[0] = 85.7; }, rows => { rows[10].v[0] = 6.3; },
    rows => { rows[4].v[0] = 55.8; }, rows => { rows[3].v.push(0); },
    rows => { rows[8].time = -1; }, rows => { rows[4].cost = Infinity; },
    rows => { rows[9].cost = 12; }, rows => { rows[12].time = 123; },
    rows => { rows[0].timeEst = true; }, rows => { rows[3].costEst = true; },
    rows => { rows[13].v[0] = 76.5; },
    rows => { Object.assign(rows[9], { ci: [2, 7] }); },
  ];
  for (const mutation of bad) {
    const data = entries();
    mutation(data);
    assert.throws(() => read(page(data)), /EFE-98/, String(mutation));
  }
  for (const term of ['86.7', '$0.295', '1 min 06 s', '/models/gpt-6-3-astra']) {
    assert.throws(() => read(page().replace(term, '?')), /EFE-98/, term);
  }
  assert.throws(() => readEfe98(page(), notes, () => 'same-id', retrieved), /duplicate model/);
  const changed = entries();
  changed[8].v[0] = 25;
  assert.throws(() => read(page(changed, entries())), /pass rate/);
  assert.equal(read(page(changed)).tables['efe-98'][0].rows[5].values[0], 25);
});
