import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupEditions } from '../../src/lib/benchmark-editions.ts';

const release = (id: string, successor?: string, released = '2025-07', family = 'demo') =>
  ({ id, released, family, successor });

test('an explicit successor breaks a release-date tie without changing the catalog', () => {
  const current = release('artifactsbench');
  const older = release('artifactsbench-gemini-0506', current.id);
  const catalog = Object.freeze([Object.freeze(current), Object.freeze(older)]);
  assert.deepEqual(groupEditions(catalog).get('demo'), [older, current]);
  assert.deepEqual(catalog, [current, older]);
});

test('a chain of tied releases stays in order, including shared successors', () => {
  const a = release('a', 'b'), b = release('b', 'c'), c = release('c');
  const other = release('other', 'c');
  assert.deepEqual(groupEditions([c, b, a, other]).get('demo'), [a, b, other, c]);
});

test('dates take precedence, families stay separate, and unlinked ties keep their input order', () => {
  const newer = release('new', 'older', '2025-07-20');
  const older = release('older');
  const tied = release('another');
  const foreign = release('foreign', 'older', '2025-07', 'elsewhere');
  const groups = groupEditions([newer, older, foreign, tied, { ...release('single'), family: undefined }]);
  assert.deepEqual([...groups.keys()], ['demo', 'elsewhere']);
  assert.deepEqual(groups.get('demo'), [older, tied, newer]);
  assert.deepEqual(groups.get('elsewhere'), [foreign]);
});

test('a successor cycle cannot silently select a current edition', () => {
  assert.throws(() => groupEditions([release('a', 'b'), release('b', 'a')]), /Circular succession.*demo/);
});
