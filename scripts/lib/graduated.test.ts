import test from 'node:test';
import assert from 'node:assert/strict';
import { graduatedLookup } from '../../src/lib/graduated.ts';

const url = 'https://arxiv.org/abs/2602.02676';
const catalog = [
  { name: 'AdaptMMBench', links: { paper: url } },
  { name: 'AgentEval (AgentGym)', aliases: ['AgentEval'], links: { paper: 'https://arxiv.org/abs/2406.04151' } },
  { name: 'ScreenTest', links: { site: 'https://example.org' } },
];
const graduated = graduatedLookup(catalog);

test('a left-out find that came into the catalog with the same paper and name has graduated', () => {
  assert.equal(graduated({ name: 'AdaptMMBench', url }), true);
  assert.equal(graduated({ name: 'Adapt-MMBench: Benchmarking Adaptive Reasoning', url: 'https://arxiv.org/pdf/2602.02676v2' }), true);
  assert.equal(graduated({ name: 'AdaptMMBench (20 stars)', url: 'https://huggingface.co/papers/2602.02676' }), true);
});

test('another part of the same paper, a namesake and a find without a paper stay left out', () => {
  assert.equal(graduated({ name: 'AdaptMMBench-Train', url }), false);
  assert.equal(graduated({ name: 'AgentGym', url: 'https://arxiv.org/abs/2406.04151' }), false);
  assert.equal(graduated({ name: 'AdaptMMBench', url: 'https://arxiv.org/abs/2602.99999' }), false);
  assert.equal(graduated({ name: 'ScreenTest', url: 'https://example.org' }), false);
  assert.equal(graduated({ name: 'AdaptMMBench' }), false);
});
