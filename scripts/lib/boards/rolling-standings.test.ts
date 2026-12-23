import test from 'node:test';
import assert from 'node:assert/strict';
import { duelRows } from '../../leaderboards/duellab-gamebench-2.ts';
import { orbiaRows } from '../../leaderboards/orbia.ts';
import { daxRows } from '../../leaderboards/daxbench-2.ts';

const row = (cells: string[], attrs = '') =>
  '<tr ' + attrs + '>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
const range = (n: number, f: (i: number) => string) => Array.from({length: n}, (_, i) => f(i + 1)).join('');
const dax = 'v2.0 · 105 models tested on 94 DAX tasks<table>' +
  row(['# Rank', 'Model', 'Score', 'Accuracy', 'Syntax', 'Tasks']) + row(['90–100% solved']) +
  range(50, i => row([String(i), '<span>Model ' + i + '</span><span>Auto</span><span>Provider</span>',
    (100 - i) + '% $1.50 per run', '98.94%', '100%', '93 / 94'])) + '</table>';

test('DAXBench reads the 50 visible settings and refuses a shifted, partial or duplicate table', () => {
  const rows = daxRows(dax);
  assert.equal(rows.length, 50);
  assert.deepEqual(rows[0], { model: 'Model 1', score: 99, setting: 'Auto',
    metrics: { accuracy: 98.94, syntax: 100, completed: 93 } });
  for (const bad of [dax + dax, dax.replace('v2.0', 'v3.0'), dax.replace('Syntax', 'Quality'),
    dax.replace('93 / 94', '91 / 94'), dax.replace('93 / 94', '93 / 95'), dax.replace('Model 2<', 'Model 1<'),
    dax.replace('99% $', '$'), dax.replace('>50</td>', '>51</td>'), dax.slice(0, dax.lastIndexOf('<tr')) + '</table>'])
    assert.throws(() => daxRows(bad), /DAXBench/);
});

const orbia = 'ORBIA v1.1 · Reach%<table>' +
  row(['Model', 'Overall', 'Control', 'Quality', 'Input preservation', 'Persistence',
    '3D consistency', 'Stability', 'Reach%', 'Tail quality']) +
  range(33, i => row(['<span>Model ' + i + '<small>Camera</small></span><a class="lb-link" href="https://example.org/">+</a>',
    '75.24', '85.77', '70.46', '74.54', '84.14', '73.95', '66.47', '80.9%', '0.00'])) + '</table>';
test('Orbia isolates the edition, preserves zero and reads both diagnostics in their own units', () => {
  const rows = orbiaRows(orbia);
  assert.equal(rows.length, 33);
  assert.deepEqual(rows[0], { model: 'Model 1', setting: 'Camera', score: 75.24, link: 'https://example.org/',
    metrics: { control: 85.77, quality: 70.46, inputPreservation: 74.54, persistence: 84.14,
      consistency3d: 73.95, stability: 66.47, reach: 80.9, tailQuality: 0 } });
  for (const bad of [orbia.replace('v1.1', 'v1.0'), orbia.replace('Tail quality', 'Latency'),
    orbia.replace('75.24', ''), orbia.replace('0.00', ''), orbia.replace('Model 2<', 'Model 1<'),
    orbia.replace('lb-link', 'other'), orbia.replace('80.9%', '80.9'), orbia + orbia,
    orbia.slice(0, orbia.lastIndexOf('<tr')) + '</table>'])
    assert.throws(() => orbiaRows(bad), /Orbia/);
});

const release = 'gb2-20261222-000000000000';
const identity = (n: number, ranked: boolean) =>
  'data-public-row-id="publication-row.v1:mixed:model-' + n + ':0000000000000000" data-ranking-status="' +
  (ranked ? 'ranked' : 'provisional') + '" data-official-rank="' + (ranked ? n : '') + '"';
const name = (n: number) => '<a href="model-model-' + n + '">Model ' + n + '</a>';
const ranked = (n: number) => row([name(n), 'High', '70.1', '70.2', '90.2', '1 / 2 / 3',
  '<span title="Based on 7 observed generation runs">$1.20</span>',
  '88% worked first try, 12% worked after repair or resend, 0% failed across n=8', '50%'],
  identity(n, true)).replace('<td>50%', '<td data-coverage="0.5">50%');
const page = '<table id="leaderboard-detailed-table" data-row-source="leaderboard-rows/reasoning-variants.json" ' +
  'data-row-source-release="' + release + '" data-row-total="367" data-row-ranked-count="366" data-row-partial-count="0">' +
  row(['Model', 'Reasoning', 'Score', 'Strength', 'Best', 'W / D / L', 'Cost / player', 'Codegen', 'Opponents played']) +
  range(100, ranked) + '</table><h2 id="unranked-title">Not ranked (27)</h2><table id="leaderboard-unranked-table">' +
  row(['Model', 'Reasoning', 'Score so far', 'Why not ranked']) +
  range(27, i => row([name(i + 366), 'Low', '0', 'Incomplete'], identity(i + 366, false))) + '</table>';
const more = { public_release_id: release, schema_version: 1, leaderboard: 'reasoning-variants', inline_rows: 100,
  rows_html: range(266, i => ranked(i + 100)) + row(['Prompt example'], 'data-ranking-status="reference" data-row-label="Prompt example"') };

test('DuelLab reads the full ranked list and pending entries while excluding its prompt example', () => {
  const rows = duelRows(page, more);
  assert.equal(rows.length, 393);
  assert.equal(rows[100].model, 'Model 101');
  assert.equal(rows[365].metrics?.opponentCoverage, 50);
  assert.equal(rows[365].metrics?.costPerPlayer, 1.2);
  assert.equal(rows[365].metrics?.testedPrograms, 8);
  assert.equal(rows[366].setting, 'pending; Low; Incomplete');
  assert.equal(rows[392].score, 0);
  assert.ok(!rows.some(r => r.model === 'Prompt example'));
});

test('DuelLab rejects a stale release, missing rank, duplicate identity, hidden replacement or lost metric', () => {
  for (const bad of [page.replace(release, 'gb2-20261217-000000000000'), page.replace('Not ranked (27)', 'Not ranked (28)'),
    page.replace('Not ranked', 'Retired'), page.replace('data-coverage="0.5"', 'data-coverage=""')])
    assert.throws(() => duelRows(bad, more), /DuelLab/);
  for (const rows_html of [more.rows_html.slice(10), more.rows_html.replace(ranked(101), ranked(102)),
    more.rows_html.replace('rank="101"', 'rank="103"'), more.rows_html.replace('Prompt example', 'Former model'),
    more.rows_html.replace('Based on 7', 'Changed'), more.rows_html.replace('1 / 2 / 3', ''),
    more.rows_html.replace('70.1', ''), more.rows_html.replace('model-101:', 'model-102:')])
    assert.throws(() => duelRows(page, { ...more, rows_html }), /DuelLab/);
});
