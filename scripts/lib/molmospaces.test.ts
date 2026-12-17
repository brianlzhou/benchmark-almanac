import assert from 'node:assert/strict';
import { test } from 'node:test';
import board from '../leaderboards/molmospaces.ts';
import { refreshBoardTables } from './board-tables.ts';

const files = ['ms_pick', 'ms_pick_place', 'ms_open', 'ms_close'];
const names = ['Pick-v1', 'Pick & Place-v1', 'Open-v1', 'Close-v1'];
const tasks = [
  { id: 'combined_easy', combined: true },
  ...files.map((id, i) => ({ id, label_short: names[i], policies: i === 0 ? ['full', 'single'] : ['full'] })),
];
const meta = 'file,Policy,Embodiment,VLM,Data Source\nfull,Full,Robot,,Real\nsingle,Single,Robot,Reader,ID';
const oracle = 'category,total,oracle_successes,oracle_rate_pct,oracle_ci_95_low_pct,oracle_ci_95_high_pct,jerk_joint_mean,jerk_joint_std';
const end = ',successes,success_rate_pct,ci_95_low_pct,ci_95_high_pct';
const partial = oracle + '\nOVERALL,100,60,60,50,70,2,0.4';
const full = oracle + end + '\nOVERALL,100,80,80,70,90,3,0.6,65,65,55,75';

test('MolmoSpaces distinguishes an unreported task from an unreadable listed result', async t => {
  let change = (_path: string, data: string) => data;
  // Skip only this reader’s politeness delay for in-memory responses.
  const timer = globalThis.setTimeout;
  t.mock.method(globalThis, 'setTimeout', (fn: () => void, ms: number) => timer(fn, ms === 1100 ? 0 : ms));
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const path = new URL(url).pathname.replace('/benchmark/data/', '');
    const data = path === 'index.json' ? JSON.stringify({ tasks }) : path.endsWith('/metadata.csv') ? meta :
      path.endsWith('/single.csv') ? partial : full;
    return new Response(change(path, data));
  });
  const read = () => board.fetchWithTables!(() => undefined, '2026-12-17');
  const { rows, tables } = await read();
  const single = rows.find(r => r.model === 'Single')!;
  assert.equal(single.score, 15);
  assert.deepEqual(single.metrics, { ms_pick: 60, taskTypesReported: 1 });
  assert.equal(single.setting, 'VLM Reader · Using MolmoSpaces data');
  assert.equal(rows.find(r => r.model === 'Full')?.score, 80);
  assert.deepEqual(tables.molmospaces.map(t => t.rows.length), [2, 1, 1, 1]);
  assert.deepEqual(tables.molmospaces[0].rows[1].values, [60, 50, 70, null, null, null, 100, 60, null, 2, 0.4]);
  assert.deepEqual(tables.molmospaces[0].rows[0].values, [80, 70, 90, 65, 55, 75, 100, 80, 65, 3, 0.6]);
  for (const invalid of ['', partial + '\n' + partial.split('\n')[1], partial.replace('60,60', '50,60'),
      partial.replace('50,70', '50,55'), partial.replace('0.4', '-0.4')]) {
    change = (path, data) => path === 'ms_pick/single.csv' ? invalid : data;
    await assert.rejects(read(), /MolmoSpaces/);
  }
  change = (path, data) => path === 'ms_open/metadata.csv' ? data.replace(',,Real', ',Other,Real') : data;
  await assert.rejects(read(), /inconsistent MolmoSpaces policy/);
  change = (path, data) => path === 'ms_pick/full.csv' ? partial : data;
  const changed = await read();
  assert.throws(() => refreshBoardTables(JSON.stringify(tables, null, 2), changed.tables,
    new Set(['molmospaces']), new Set()), /Review changed scope/);
});
