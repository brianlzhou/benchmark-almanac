import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bridgeRows } from '../../leaderboards/bridge-clinical-text.ts';

type Table = Record<string, Record<number, string | number | null>>;
function fixture() {
  const column = (value: string | number) => Object.fromEntries(Array.from({ length: 125 }, (_, i) => [i, value]));
  const table: Table = {
    T: column(0), Model: column(''), 'Model: Domain': column('General'), 'Model: License': column('Example'),
    'Model: Accessibility': column('Open Source'), 'Size (B)': column('Unknown'), 'Model: Size Range': column('Unknown'),
    'Average Performance': column('45.12'),
  };
  for (let i = 0; i < 125; i++) table.Model[i] = 'Model ' + i;
  for (let i = 0; i < 87; i++) table['Task ' + i] = column(25);
  table.Model[0] = 'Sage-Med-Preview-Non-Thinking';
  table.Model[1] = 'Sage-Med-Preview-Thinking';
  table.Model[2] = 'NaN';
  table['Model: License'][0] = table['Model: License'][1] = 'bare';
  table['Average Performance'][1] = '0';
  table['Task 0'][1] = 0;
  return table;
}
const read = (t: Table) => bridgeRows(JSON.stringify(t, null, 4).replaceAll('"bare"', 'NaN'), 'Few-Shot');

test('BRIDGE leaves two unpublished licenses empty and keeps the published scores', () => {
  const t = fixture();
  const { rows, tasks } = read(t);
  assert.equal(rows.length, 125);
  assert.equal(tasks.length, 87);
  assert.deepEqual(rows.slice(0, 2).map(r => [r.license, r.score, r.setting, r.metrics?.['Task 0']]), [
    [undefined, 45.12, 'Few-Shot, non-thinking', 25], [undefined, 0, 'Few-Shot, thinking', 0],
  ]);
  assert.equal(rows[2].model, 'NaN');
  assert.equal(rows[2].license, 'Example');
  t['Model: License'][1] = 'Published';
  assert.equal(read(t).rows[1].license, 'Published');
});

test('BRIDGE rejects missing scores, invalid numbers, unreviewed license gaps and incomplete tables', () => {
  for (const mutate of [
    (t: Table) => { t['Task 0'][0] = 'bare'; },
    (t: Table) => { t['Task 0'][1] = 'NaN'; },
    (t: Table) => { t['Task 0'][2] = null; },
    (t: Table) => { t['Task 0'][2] = 101; },
    (t: Table) => { t['Average Performance'][0] = 'bare'; },
    (t: Table) => { t['Average Performance'][0] = '42 trailing'; },
    (t: Table) => { t['Model: License'][0] = 'NaN'; },
    (t: Table) => { t['Model: License'][2] = 'bare'; },
    (t: Table) => { t.Model[4] = t.Model[3]; },
    (t: Table) => { delete t['Task 3'][2]; },
    (t: Table) => { delete t['Task 3']; },
  ]) {
    const t = fixture();
    mutate(t);
    assert.throws(() => read(t), /BRIDGE|JSON/, String(mutate));
  }
});
