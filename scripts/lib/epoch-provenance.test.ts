import test from 'node:test';
import assert from 'node:assert/strict';
import { excludedEpochFeed } from './epoch-provenance.ts';

test('both CritPt feeds stay excluded when their names or files change', () => {
  for (const [name, file] of [['CritPt', 'critpt_external.csv'], ['CritPt v2', 'critpt_v2_external.csv']]) {
    assert.equal(excludedEpochFeed(name, file), true);
    assert.equal(excludedEpochFeed(name, 'new.csv'), true);
    assert.equal(excludedEpochFeed('Renamed', file), true);
  }
  assert.equal(excludedEpochFeed(' CritPt-V2 ', 'new.csv'), true);
  assert.equal(excludedEpochFeed('Renamed', 'external/CritPt_v2_external.csv'), true);
  assert.equal(excludedEpochFeed('CritPt sample', 'other.csv'), false);
  assert.equal(excludedEpochFeed('ProofBench', 'proofbench_external.csv'), false);
});
