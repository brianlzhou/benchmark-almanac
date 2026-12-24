import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slidesCount, slidesRows } from '../../leaderboards/deskeval-slides.ts';
import { millionRows } from '../../leaderboards/frontier3d-million.ts';

const formula = 'Overall = 0.35 × L1 + 0.30 × L2 + 0.35 × L3 (out of 100)';
const site = '<script src="/deskeval-slides/assets/site-app.js?v=wb-20261219b"></script>' +
  '<p>12 agent configurations were evaluated on all 192 real office tasks.</p>' + formula;
const asset = formula + ' L0 Render validity (%) Mean cost ($ / task, lower is better) r.valid}/192 ' +
  'const MODELS = [' + Array.from({ length: 12 }, (_, i) =>
    "{m: 'System " + i + "', h: 'Claude Code', e: 'Medium', l0: 100.00, valid: 192, " +
    "l1: 98.71, l2: 90.27, l3: 64.38, cost: 2.07, all: 84.16,},").join('') + '];';

test('DeskEval keeps the published overall and per-task cost alongside deck counts and dimensions', () => {
  const items = slidesRows(asset, slidesCount(site));
  assert.equal(items.length, 12);
  assert.deepEqual(items[0].values, [100, 192, 98.71, 90.27, 64.38]);
  assert.equal(items[0].row.score, 84.16);
  assert.equal(items[0].row.setting, 'effort Medium');
  assert.equal(items[0].row.cost, 2.07);
  assert.equal(items[0].harnessId, 'claude-code');
  assert.equal(slidesRows(asset.replace('84.16', '84.18'), 12)[0].row.score, 84.18);
});

test('DeskEval rejects changed task scope, missing or repeated systems and executable fields', () => {
  for (const s of ['192', 'wb-20261219b', '0.30']) assert.throws(() => slidesCount(site.replace(s, 'changed')));
  assert.throws(() => slidesRows(asset, 13));
  for (const [from, to] of [['192', '191'], ['valid: 192', 'valid: 191'], ['System 1', 'System 0'],
    ['Claude Code', 'Unknown'], ['2.07', 'fn()'], ['2.07', '0.00'], ['84.16', '101'], [' / task', ' / run'],
    ['MODELS', 'MODELS = []; const MODELS']]) assert.throws(() => slidesRows(asset.replace(from, to), 12), /DeskEval/);
});

const systems = ['Opus 5.6', 'GPT-6.3 Astra', 'Fable 5.2', 'Opus 5.5', 'Gemini 4 Neon', 'DeepSeek V4.1 Flash 1214',
  'Kimi K3.1 Pro', 'Qwen 4 Max', 'Muse Wonder 1.0', 'Grok 4.7', 'GLM-5.4'];
function table(full: boolean) {
  return '<table aria-label="Elo rankings' + (full ? ' with average inference cost and build time per project' : '') +
    '"><tr><th>Model</th><th>Elo</th>' + (full ? '<th>Cost</th><th>Time</th>' : '') + '</tr>' +
    systems.map((name, i) => '<tr><th>' + (i + 1) + ' ' + name + '</th><td aria-hidden="true"></td>' +
      '<td>' + (1531 - i).toLocaleString('en-US') + ' + 238 /− 132 at 95% confidence</td>' +
      (full ? '<td>$ 12.63</td><td>40 min</td>' : '') + '</tr>').join('') + '</table>';
}
const html = table(false) + '<section id="results" aria-label="Frontier3D report">' + table(true) + '</section>';

test('Million preserves signed offsets and checks both views before adding project statistics', () => {
  const rows = millionRows(html);
  assert.equal(rows.length, 11);
  assert.equal(rows[0].model, 'Opus 5.6');
  assert.throws(() => millionRows(html.replaceAll('Opus 5.6', 'Opus 5.7')), /Frontier3D/);
  assert.throws(() => millionRows(html.replaceAll('Opus 5.6', 'Opus 5.5')), /Frontier3D/);
  const [r] = rows;
  assert.deepEqual([r.score, r.low, r.high, r.cost], [1531, 1399, 1769, 12.63]);
  assert.deepEqual(r.metrics, { ci95_upper_offset: 238, ci95_lower_offset: -132, buildMinutes: 40 });
  for (const [from, to] of [['238', '239'], ['132', '131'], ['95%', '90%'], ['40 min', '40 hours'], ['12.63', '12'],
    ['1,531', '1,532'], ['Opus 5.5', 'Opus 5.6'], ['GLM-5.4', 'Grok 4.7'], ['per project', 'per run']])
    assert.throws(() => millionRows(html.replace(from, to)), /Frontier3D/, from);
});
