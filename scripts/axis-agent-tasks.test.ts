import test from 'node:test';
import assert from 'node:assert/strict';
import { axisTaskRows } from './lib/boards/axis-agent-tasks.ts';
import { scoreValues } from './lib/score-precision.ts';
import { checkRetainedParticipants } from './lib/board-identities.ts';
import geo from './leaderboards/geobenchx-2.ts';
import snow from './leaderboards/insar-snow-axis-spatial.ts';

type Board = 'GeoBenchX' | 'InSAR Regional Snow Mapping';
const insar = 'InSAR Regional Snow Mapping';
const placeholder = 'Claude Opus 5.6 (high), Claude Code';

function fixture(board: Board, change = '') {
  const geo = board === 'GeoBenchX';
  const count = (geo ? 107 : 21) - Number(change === 'truncated');
  const headline = board + ' score';
  const visible = Array.from({ length: count }, (_, i) => i);
  const table = (kind: string, header: string, values: (i: number) => string[]) => {
    const rows = [...visible];
    if (kind === 'rank' || kind === 'time' || change === 'completed' || change === 'orphan' && kind === 'tokens') rows.push(-1);
    if (change === 'duplicate' && kind === 'rank') rows.push(1);
    if (change === 'drop' && kind === 'tokens') rows.splice(1, 1);
    const tag = (r: string[]) => '<tr>' + r.map(v => '<td>' + v + '</td>').join('') + '</tr>';
    function one(ids: number[]) {
      return '<table>' + tag(header.split('|')) + ids.map(i => {
        const name = i === -1 ? placeholder : 'Agent ' + i + ' (high), Harness';
        const id = i === -1 ? 'claude-code-claude-opus-5-6-high' : 'agent-' + i;
        const cells = values(i);
        if (i === -1 && change !== 'completed' && (kind === 'rank' || kind === 'time')) cells[1] = 'No data';
        if (i === -1 && change === 'partial' && kind === 'time') cells[1] = '1 min';
        if (i === 1 && change === 'unscored' && kind === 'rank') cells[1] = 'No data';
        if (i === 1 && change === 'conflict' && kind === 'cost') cells[0] = '49';
        if (i === 1 && change === 'width' && kind === 'details') cells.pop();
        if (i === 1 && change === 'cache' && kind === 'tokens') cells[2] = 'No data';
        if (i === 1 && change === 'units' && kind === 'tokens') cells[3] = '3 USD';
        if (i === 1 && change === 'split' && kind === 'split') cells[1] = 'No data';
        if (i === 1 && change === 'wrong-price' && kind === 'details') cells[4] = '$0.06';
        if (i === 1 && change === 'no-price' && kind === 'details') cells[2] = 'No data';
        const slug = change === 'swap' && kind === 'time' && i === 1 ? 'wrong' : id;
        return tag(['<a href="/arena/models/' + slug + '">' + name + '</a>', ...cells]);
      }).join('') + '</table>';
    }
    return one(rows) + one([0]);
  };
  return '<table><tr><th>Configuration</th><th>Score</th></tr><tr><td>Summary only</td><td>95.0</td></tr></table>' +
    table('rank', 'Model|Developer|' + headline, () => ['Anthropic', '50']) +
    table('cost', 'Model|' + headline + '|Cost per task (USD)|On the Pareto line', () => ['50', '$0.00', 'Yes']) +
    table('details', 'Model|Developer|Uncached input|Cached input|Output|Not split by token type|Total',
      () => ['Anthropic', '$0.00', '$0.00', '$0.00', '$0.00', '$0.00']) +
    table('tokens', 'Model|Developer|Uncached input|Cached input|Output (reasoning included)|Total',
      () => ['Anthropic', '1.2M', '0', '3k', '1.2M']) +
    table('time', 'Model|Developer|Time per task (min)', () => ['Anthropic', '0.5 min']) +
    table('timePlot', 'Model|' + headline + '|Time per task (minutes)|On the Pareto line', () => ['50', '0.5 min', 'No']) +
    table('release', 'Model|' + headline + '|Release date', () => ['50', 'No data']) +
    (geo ? table('split', 'Model|Total|Solvable tasks|Correct rejection|Impossible tasks answered|Solvable tasks refused',
      () => ['50', '48', '52', '11%', '0%']) : '');
}

test('Axis excludes only verified placeholders and accepts complete published scores', () => {
  for (const name of [insar, 'GeoBenchX'] as const) {
    const rows = axisTaskRows(fixture(name), name);
    assert.equal(rows.length, name === insar ? 21 : 107);
    assert.equal(rows[0].cost, 0);
    assert.equal(rows[0].score, 50);
    assert.equal(rows[0].tokens, 3000);
    assert.equal(rows[0].metrics?.uncachedInput, 1200000);
    assert.equal(rows[0].metrics?.cachedInput, 0);
    assert.equal(rows[0].metrics?.latency, 30);
    assert.equal(rows[0].metrics?.solvableRefused, name === insar ? undefined : 0);
    const added = axisTaskRows(fixture(name, 'completed'), name);
    assert.equal(added.length, rows.length + 1);
    assert.equal(added.at(-1)?.model, 'Claude Opus 5.6');
  }
});

test('Axis rejects missing measurements, inconsistent joins and new placeholders', () => {
  for (const change of ['orphan', 'duplicate', 'drop', 'partial', 'unscored', 'conflict', 'width', 'cache', 'units', 'swap', 'truncated',
    'wrong-price', 'no-price'])
    assert.throws(() => axisTaskRows(fixture(insar, change), insar), /Axis Spatial/, change);
  assert.throws(() => axisTaskRows(fixture('GeoBenchX', 'split'), 'GeoBenchX'), /invalid score/);
  const sonnet = fixture(insar).replaceAll('Claude Opus 5.6', 'Claude Sonnet 5.6').replaceAll('opus-5-6-high', 'sonnet-5-6-high');
  assert.equal(axisTaskRows(sonnet, insar).length, 21);
  assert.throws(() => axisTaskRows(sonnet.replaceAll('sonnet-5-6-high', 'opus-5-6-high'), insar), /unexpected unscored/);
  const unknown = fixture(insar).replaceAll('Claude Opus 5.6', 'Future Model');
  assert.throws(() => axisTaskRows(unknown, insar), /unexpected unscored/);
});

test('Axis retains a reported zero, missing and itemized costs independently', () => {
  const unpriced = 'nemotron-3-5-bolt-e4b-reasoning';
  const unsplit = 'qwen-code-qwen-3-6-35b-a3b-reasoning';
  const html = fixture('GeoBenchX').replaceAll('agent-1"', unsplit + '"').replaceAll('agent-2"', unpriced + '"');
  const source = html.replace(/<tr>.*?<\/tr>/g, row => {
    if (row.includes(unpriced)) return row.replaceAll('$0.00', 'No data').replace('>Yes<', '>No data<');
    if (row.includes(unsplit) && row.split('$0.00').length === 6)
      return row.replace('$0.00', 'No data').replace('$0.00', 'No data').replace('$0.00', 'No data');
    return row;
  });
  const rows = axisTaskRows(source, 'GeoBenchX');
  const stored = rows.map(r => scoreValues(r, false, geo.exactMetrics));
  assert.equal(stored[1].cost, null);
  assert.equal(stored[2].cost, null);
  assert.equal(stored[1].metrics?.listedCost, 0);
  assert.equal(stored[1].metrics?.unsplitCost, 0);
  assert.equal(stored[1].metrics?.inputCost, undefined);
  assert.equal(stored[2].metrics?.listedCost, undefined);
  assert.equal(stored[2].metrics?.unsplitCost, undefined);
  assert.equal(stored[0].metrics?.inputCost, 0);
  assert.equal(geo.stats?.impossibleAnswered.unit, '%');
  assert.equal(geo.stats?.solvableRefused.unit, '%');
});

test('A new Axis configuration cannot replace an old participant', () => {
  for (const board of [geo, snow]) {
    assert.equal(board.retainParticipants, true);
    assert.equal(board.harnesses, 'system');
    assert.deepEqual(board.reference, ['Terminus-2']);
    const old = { rows: [[board.benchmark, 'prior', 'high', 'Claude Code'] as const] };
    const changed = { rows: [[board.benchmark, 'prior', 'low', 'Claude Code'] as const] };
    assert.throws(() => checkRetainedParticipants(old, changed), /lost a participant/);
  }
});
