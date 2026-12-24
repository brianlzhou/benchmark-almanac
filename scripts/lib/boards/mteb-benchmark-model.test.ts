import assert from 'node:assert/strict';
import test from 'node:test';
import { benchmarkModel } from './mteb-benchmark-model.ts';
import { makeResolver } from '../models.ts';

test('MAEB and MIEB Lite check both the model owner and the card before matching a short name', () => {
  const resolve = makeResolver();
  for (const [name, id] of [
    ['BidirLM/BidirLM-Omni-2.5B-Embedding', 'bidirlm-omni-2-5b-embedding'],
    ['Haon-Chen/e5-omni-3B', 'e5-omni-3b'],
    ['Haon-Chen/e5-omni-7B', 'e5-omni-7b'],
    ['LCO-Embedding/LCO-Embedding-Omni-3B', 'lco-embedding-omni-3b'],
    ['LCO-Embedding/LCO-Embedding-Omni-7B', 'lco-embedding-omni-7b'],
    ['Tevatron/OmniEmbed-v0.1', 'omniembed-v0-1'],
    ['encord-team/ebind-full', 'ebind-full'],
  ]) {
    const url = 'https://huggingface.co/' + name;
    const row = benchmarkModel({ name, url });
    assert.deepEqual(row, { model: name, link: url });
    const match = resolve(row.model);
    assert.equal(match?.id, id);
    assert.equal(match?.setting, undefined);
    const short = name.split('/')[1], fork = 'other/' + short;
    for (const bad of [{ name: short, url }, { name: 'other/' + name, url }, { name: fork, url }, { name: fork, url: 'https://huggingface.co/' + fork },
      { name }, { name, url: url + '-2' }, { name, url: 'https://example.com/' + name }]) {
      assert.throws(() => benchmarkModel(bad), /Review changed MTEB repository/);
    }
  }
  assert.deepEqual(benchmarkModel({ name: 'example/Some Other Model' }), { model: 'Some Other Model' });
});
