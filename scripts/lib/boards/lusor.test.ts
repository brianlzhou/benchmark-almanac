import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';
import { indexParticipants } from '../../../src/lib/measure-participants.ts';
import { lusorTables } from './lusor.ts';

const archive = (JSON.parse(readFileSync(new URL('../../../data/measure-tables.json', import.meta.url), 'utf8')) as MeasureTables).androidworld;
const added = archive.filter(t => t.key.startsWith('lusor-'));

test('Lusor keeps both judgments of one run together and separate from the earlier study', () => {
  assert.ok(archive.some(t => t.key === 'space-gui'));
  assert.equal(added.length, 3);
  const [grade, ratios, apps] = added;
  assert.match(grade.condition, /step limits/);
  assert.equal(grade.rows.length, 1);
  assert.deepEqual(grade.rows[0].values, [100, 116, 96.8, 100, 98.3, 114, 93.9, 99.5, 22, 48.2, 8617.8, 0.017, 2.95, 2.75, 0.2, 97, 37]);
  assert.deepEqual(ratios.rows[0].values.slice(0, 8), [62, 53, 41, 35, 8, 7, 5, 4]);
  assert.equal(apps.rows.length, 21);
  assert.equal(apps.rows.reduce((sum, row) => sum + row.values[0]!, 0), 116);
  assert.ok(added.flatMap(t => t.rows).every(r => !r.model && r.harnessId === 'lusor' && r.productId === 'lusor-cloud'));
  const participants = indexParticipants({ androidworld: added });
  assert.equal(participants.product.get('lusor-cloud')?.[0].entries[0].anchor, 'measure-lusor-2026-11-09-row-1');
  assert.equal(participants.harness.get('lusor')?.[0].entries[0].anchor, 'measure-lusor-2026-11-09-row-1');
});

test('Lusor rejects missing or edited release files', async () => {
  await assert.rejects(lusorTables(async () => 'changed', '2026-12-21'), /changed release/);
});
