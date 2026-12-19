import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeasureTable } from '../../../src/lib/measure-tables.ts';
import { checkVibricsPipelines, vibricsNumber, vibricsRefinement, vibricsTables } from './vibrics.ts';

test('Vibrics preserves negative correlations and distinguishes blanks from zeros', () => {
  assert.equal(vibricsNumber('-16.37'), -16.37);
  assert.equal(vibricsNumber('0.00', true), 0);
  assert.equal(vibricsNumber('', true), null);
  for (const value of ['', ' ', '1.2', '1.000', '1%', 'NaN', '--', '1e2']) assert.throws(() => vibricsNumber(value));
});

test('Vibrics allows missing expert ranks only for the initial video', () => {
  const initial = { method: 'Initial', mean_rank: '', top1_pct: '', fulfillment: '70.47', craft: '63.28', utility: '66.88',
    vbench_subject: '81.75', vbench_background: '88.74', vbench_imaging: '66.50', videoscore2_alignment: '3.77',
    videoscore2_visual: '4.18', videoscore2_physical: '3.85' };
  assert.deepEqual(vibricsRefinement(initial).values, [null, null, 70.47, 63.28, 66.88, 81.75, 88.74, 66.5, 3.77, 4.18, 3.85]);
  for (const patch of [{ method: 'Resample' }, { mean_rank: '0.00' }, { top1_pct: '0.00' }, { craft: '' }])
    assert.throws(() => vibricsRefinement({ ...initial, ...patch }));
});

function fixture() {
  const data: Record<string, string>[] = [];
  const tables: MeasureTable[] = [];
  for (const [panel, subset] of [['full', 'full_240'], ['annotated', 'annotated_120']]) {
    const expert = panel === 'annotated';
    const rows = Array.from({ length: 25 }, (_, i) => ({
      subset, generator: 'G' + Math.floor(i / 5), prompt_source: 'S' + i % 5,
      fulfillment: '60.00', craft: '30.00', utility: '45.01', holistic: '21.20', human: expert ? '0.00' : '',
    }));
    data.push(...rows);
    for (const structured of [true, false]) {
      const names = structured ? ['Fulfillment', 'Craft', 'Utility'] : expert ? ['Holistic', 'Human'] : ['Holistic'];
      tables.push({
        key: panel + (structured ? '-structured' : '-holistic'), title: 'Example', condition: 'Example', retrieved: '2026-12-18',
        source: 'https://arxiv.org/html/2612.12662v1#A4.T' + (structured ? 16 : 17), locator: 'Example',
        columns: names.map(name => ({ name, unit: 'score', definition: name, kind: 'score', better: 'higher' })),
        rows: rows.map(r => ({ label: r.generator, setting: r.prompt_source,
          values: structured ? [60, 30, 45.01] : expert ? [21.2, 0] : [21.2] })),
      });
    }
  }
  return { data, tables };
}

test('Vibrics compares all pipeline settings with their correct paper panels', () => {
  const { data, tables } = fixture();
  checkVibricsPipelines(data, tables);
  const changes: Record<string, string>[] = [{ generator: 'G1' }, { human: '0.00' }, { subset: 'annotated_120' }, { utility: '45.00' },
    { prompt_source: 'S1' }, { craft: '' }];
  for (const change of changes) {
    assert.throws(() => checkVibricsPipelines([{ ...data[0], ...change }, ...data.slice(1)], tables));
  }
  assert.throws(() => checkVibricsPipelines(data.slice(1), tables));
  assert.throws(() => checkVibricsPipelines(data, tables.slice(1)));
  tables[0].rows[0].model = 'wrong-variant';
  assert.throws(() => checkVibricsPipelines(data, tables));
  delete tables[0].rows[0].model;
  tables[0].columns.reverse();
  assert.throws(() => checkVibricsPipelines(data, tables));
});

test('Vibrics rejects an unrelated page before parsing its script', () => {
  assert.throws(() => vibricsTables('<html></html>', 'throw new Error()', '2026-12-18', []), /review edition/);
});
