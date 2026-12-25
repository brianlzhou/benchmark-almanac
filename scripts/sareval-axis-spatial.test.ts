import test from 'node:test';
import assert from 'node:assert/strict';
import board from './leaderboards/sareval-axis-spatial.ts';
import { snapshot, updateLedger } from './first-seen.ts';

const names = ['Claude Opus 5.6 (high)', 'Claude Sonnet 5.6 (high)', ...Array.from({ length: 15 }, (_, i) => 'Other ' + i + ' (high)')];
function page(mutate: (table: string, row: string[], i: number) => void = () => {}) {
  const table = (label: string, header: string, fields: (i: number) => string[]) => {
    const rows = names.map((name, i) => {
      const r = [name, ...fields(i)];
      mutate(label, r, i);
      return r;
    });
    return '<table>' + [header.split('|'), ...rows].map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>';
  };
  return table('scores', 'Model|SAREval score', () => ['48']) +
    table('plot', 'Model|SAREval score|Cost per question (USD)|On the Pareto line', () => ['48', '$0.023', 'Yes']) +
    table('tokens', 'Model|Developer|Uncached input|Cached input|Output (reasoning included)|Total', () => ['A', '1k', 'No data', '778', '2k']) +
    table('cost', 'Model|Developer|Uncached input|Cached input|Output|Not split by token type|Total', i =>
      i < 2 ? ['A', 'No data', 'No data', 'No data', '$0.023', '$0.023'] : ['A', '$0.003', '$0.00', '$0.020', '$0.00', '$0.023']) +
    table('time', 'Model|Developer|Time per question (s)', () => ['A', '9s']) +
    table('timeplot', 'Model|SAREval score|Time per question (seconds)|On the Pareto line', () => ['48', '9s', 'No']) +
    table('releases', 'Model|SAREval score|Release date', () => ['48', 'No data']);
}

test('SAREval distinguishes an unsplit total from a measured zero and checks the chart tables', async t => {
  let html = page();
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  const rows = await board.fetch();
  assert.equal(rows.length, 17);
  assert.equal(rows[0].cost, 0.023);
  assert.equal(rows[0].metrics?.otherCost, 0.023);
  assert.ok(!Object.hasOwn(rows[0].metrics!, 'outputCost'));
  assert.equal(rows[2].metrics?.cachedCost, 0);
  for (const [tab, pos, value] of [['cost', 5, '$0.022'], ['cost', 2, '$0'], ['plot', 1, '41'], ['timeplot', 2, '8s'], ['releases', 1, '39']] as const) {
    html = page((k, r, i) => { if (k === tab && !i) r[pos] = value; });
    await assert.rejects(board.fetch());
  }
  html = page((k, r, i) => { if (k === 'cost' && i === 2) r[2] = 'No data'; });
  await assert.rejects(board.fetch(), /Unexpected SAREval number/);
  html = page((k, r, i) => { if (k === 'plot' && i === 1) r.pop(); });
  await assert.rejects(board.fetch(), /width/);
});

test('The ledger dates only the exact SAREval expansion', () => {
  const id = board.benchmark;
  const from = [
    ...['low', 'medium', 'high', 'xhigh'].map(s => ['gemini-4-hydrogen', s]),
    ...['nemotron-3-nano-omni-30b-a3b', 'nemotron-3-5-super-vl', 'step-5-preview'].map(m => [m, 'Reasoning']),
    ['minimax-m3-1-flash', 'max'], ['inkling-2-small', 'high'],
  ];
  const to = [...from, ...['claude-opus-5-5', 'claude-sonnet-5-5', 'mistral-large-4', 'claude-haiku-5-5',
    'gemini-4-neon', 'claude-opus-5-6', 'claude-sonnet-5-6'].map(m => [m, 'high']), ['kimi-k3-1-pro', 'max']];
  const models = to.map(([id]) => ({ id }));
  const snap = (data: string[][], feed = board.url) =>
    snapshot({ boards: { [id]: { url: board.url, feed } }, rows: data.map(([m, s]) => [id, m, s, null]) }, models);
  const dated = (data: string[][], feed?: string) =>
    updateLedger({ since: '2026-11-08', updated: '', about: '', columns: [], rows: [], boards: {} },
      snap(from), snap(data, feed), '2026-12-25').rows.length;
  assert.equal(dated(to), 8);
  assert.equal(dated(to.slice(0, -1)), 0);
  assert.equal(dated(to, 'https://example.com'), 0);
  assert.equal(dated([...to.slice(0, -1), ['kimi-k3-1-pro', 'high']]), 0);
});
