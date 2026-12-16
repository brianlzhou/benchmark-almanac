import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decisionCheckpoint } from './jev-decision.ts';

const name = 'Nemotron-3.5-Decision-8B';
const prefix = 'https://huggingface.co/nvidia/NVIDIA-' + name + '-';

test('the model URL identifies each Nemotron Decision precision exactly once per board', () => {
  const seen = new Set<string>();
  for (const setting of ['NVFP4', 'BF16']) {
    const link = prefix + setting;
    const row = { name, long_name: name, variant: null, meta: { model_url: link } };
    assert.deepEqual(decisionCheckpoint(row, seen), { model: name, setting });
    assert.throws(() => decisionCheckpoint(row, seen), /repeated/);
    assert.deepEqual(decisionCheckpoint({ ...row, name: 'NVIDIA-' + name + '-' + setting, variant: setting }, new Set()), { model: name, setting });
  }
  assert.equal(decisionCheckpoint({ name: 'Nemotron 3.5 Bolt E2B' }, seen), undefined);
  assert.equal(decisionCheckpoint({ name: 'Nemotron-3.5-Decision-32B' }, seen), undefined);
});

test('missing or conflicting precision does not turn into an unspecified score', () => {
  const meta = { model_url: prefix + 'NVFP4' };
  for (const entry of [
    { name }, { name: 'NVIDIA Nemotron 3.5 Decision' }, { name, meta: { model_url: prefix + 'NVFP4-extra' } },
    { name, meta: { model_url: prefix.replace('nvidia/', 'other/') + 'NVFP4' } },
    { name: name + '-BF16', meta }, { name, meta, long_name: name + '-BF16' }, { name, meta, variant: 'BF16' },
    { name, meta: { ...meta, served_checkpoint: prefix + 'BF16' } },
    { name, meta: { ...meta, weights_repo: prefix + 'BF16' } },
    { name, meta: { ...meta, kind: 'inference technique' } },
    { name: 'Unrelated model', meta }, { name: 'other/' + name }, { name: 'Technique · ' + name },
    { name: 'New label', long_name: name }, { name: 'New label', meta: { served_checkpoint: prefix + 'BF16' } },
  ]) assert.throws(() => decisionCheckpoint(entry, new Set()), /Decision Index/);
});
