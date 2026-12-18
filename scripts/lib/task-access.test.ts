import assert from 'node:assert/strict';
import test from 'node:test';
import { TASK_ACCESS } from '../../src/lib/types.ts';

test('public tasks with licensed inputs remain distinct from a private test set', () => {
  const mixed = TASK_ACCESS['public+restricted-inputs'];
  assert.equal(mixed.group, 'public');
  assert.match(mixed.label, /permission/);
  assert.doesNotMatch(mixed.detail, /private test/);
  assert.match(TASK_ACCESS['public+private-holdout'].detail, /private test/);
  assert.equal(TASK_ACCESS['public+private-holdout'].group, 'public');
  assert.equal(TASK_ACCESS.private.group, 'private');
  assert.equal(TASK_ACCESS.unknown.group, 'unknown');
  assert.equal(TASK_ACCESS.unknown.label, '');
});

test('registration and approval are distinct conditions on the entire test set', () => {
  assert.equal(TASK_ACCESS.registration.group, 'restricted');
  assert.equal(TASK_ACCESS.restricted.group, 'restricted');
  assert.match(TASK_ACCESS.registration.detail, /without a separate review/);
  assert.match(TASK_ACCESS.restricted.detail, /requires approval/);
  assert.equal(TASK_ACCESS.public.group, 'public');
});
