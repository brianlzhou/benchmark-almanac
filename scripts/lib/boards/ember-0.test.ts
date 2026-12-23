import assert from 'node:assert/strict';
import test from 'node:test';
import { readEmber0 } from '../../leaderboards/ember-0.ts';

const columns = ['Overall', 'Plush', 'Marker', 'Sticky note', 'Ball', 'Legos', 'Blocks', 'Cereal', 'Tableware',
  'Sweep', 'T-shirt', 'Chip', 'Tongs', 'Write', 'Knot', 'Mug', 'Bottle'];

// Synthetic values exercise ties, displayed precision, launch-day models and the two December additions.
function fixture() {
  const labels = [
    ['GPT-6.3 Astra', 'OpenAI'], ['GPT-6.2 Astra', 'OpenAI'], ['GPT-6 Astra', 'OpenAI'],
    ['GPT-6.1 Sol', 'OpenAI'], ['Claude Fable 5.2', 'Anthropic'], ['Claude Opus 5.5', 'Anthropic'],
    ['Ora', 'Amazon'], ['Claude Fable 5.1', 'Anthropic'], ['Gemini 4 Argon', 'Google'],
    ['Muse Wonder 1.0', 'Meta'], ['Gemini Robotics ER 2 Preview', 'Google'], ['Grok 4.7', 'xAI'],
  ];
  const rows = labels.map(([name, org], i) => ({
    name, org, logo: '', model: name.toLowerCase().replace(/[. ]/g, '-'), v: Array<number>(17).fill(i >= 10 ? 0 : (4012 - i * 100) / 100),
    time: 180, timeEst: false, cost: name === 'Ora' ? 0.1645 : 3, costEst: name === 'Ora',
  }));
  const html = rows.map((r, i) => {
    const rate = r.v[0] ? r.v[0].toFixed(1) : '0.00';
    const cells = [String(i + 1), '<strong>' + r.name + '</strong>', rate, rate, rate, rate,
      r.costEst ? '$0.165 est.' : '$3.00', '3 min 00 s'];
    return '<a role="row" href="/leaderboard/models/' + r.model + '">' +
      cells.map(s => '<span role="cell">' + s + '</span>').join('') + '</a>';
  }).join('');
  const scope = 'Tasks 16 30 attempts each Models tested 12 Time limit 30 min per attempt. ' +
    'XDOF runs every trial on its own stations I2RT YAM (two-arm), six stations ' +
    "Coding agents only, in XDOF's harness at high reasoning effort. XDOF excludes invalidated takes, leaving 449 to 480 scored runs per model. " +
    'Time per attempt Published or measured for 12 of 12 models. Cost per attempt Published for 11 of 12 models. ' +
    'Estimated otherwise: one H100 at $3.29 per hour Leaderboard Entries 12 Top score 40.1 ' +
    "Success rate (%), the mean of the 16 tasks with equal weight, 30 trials per task before XDOF's exclusions. " +
    '# Model Overall ↓ Plush ↓ Marker ↓ Sticky note ↓ Cost / task ↓ Time / task ↓ ';
  const data = { rows, cols: [...columns] };
  return { data, render: () => scope + html + '<script>self.__next_f.push(' + JSON.stringify([1, JSON.stringify(data)]) + ')</script>' };
}

test('Ember-0 retains every task, both zeros and the distinction between reported and estimated cost', () => {
  const rows = readEmber0(fixture().render());
  assert.equal(rows.length, 12);
  assert.equal(rows[0].score, 40.12);
  assert.equal(rows[0].metrics?.bottle, 40.12);
  assert.equal(rows[0].cost, 3);
  assert.equal(rows[0].trials, undefined);
  assert.equal(rows[0].date, undefined);
  assert.equal(rows[6].cost, undefined);
  assert.equal(rows[6].metrics?.estimatedCost, 0.1645);
  assert.match(rows[10].setting!, /Preview/);
  assert.deepEqual(rows.slice(-2).map(r => r.score), [0, 0]);
});

test('Ember-0 rejects drift in protocol, coverage, identities and values', () => {
  const html = fixture().render();
  for (const token of ['30 attempts', '16 tasks', 'high reasoning', '449 to 480', 'one H100', 'Top score 40.1',
    'Sticky note ↓', '3 min 00 s', '>$3.00<', 'est.', '>40.1<', '/models/ora', '>12</span>', '>Grok 4.7<']) {
    assert.throws(() => readEmber0(html.replace(token, '?')), /Ember-0/, token);
  }
  const mutations: ((d: ReturnType<typeof fixture>['data']) => void)[] = [
    d => { d.rows.pop(); }, d => { d.rows[7] = d.rows[1]; }, d => { d.cols.reverse(); },
    d => { d.rows[5].v.pop(); }, d => { d.rows[2].v[15] = 60; }, d => { d.rows[11].v[10] = -1; },
    d => { d.rows[9].org = 'Other'; }, d => { d.rows[6].costEst = false; }, d => { d.rows[8].timeEst = true; },
    d => { d.rows[1].v[3] = 39.121; }, d => { d.rows[2].model = 'other'; },
  ];
  for (const mutate of mutations) {
    const f = fixture();
    mutate(f.data);
    assert.throws(() => readEmber0(f.render()), /Ember-0/);
  }
});
