import assert from 'node:assert/strict';
import test from 'node:test';
import board, { trustyRows } from '../../leaderboards/trustywebbench-v1-8-google.ts';
import { makeResolver } from '../models.ts';
import { boardLabel, citationLabel } from '../../../src/lib/fixed-sources.ts';

test('Google names both catalog models in its TrustyWebBench report', () => {
  const resolve = makeResolver(board.aliases);
  assert.equal(resolve('Gemini Hydrogen')?.id, 'gemini-4-hydrogen');
  assert.equal(resolve('Gemini Helium')?.id, 'gemini-helium');
  assert.equal(boardLabel(board.benchmark, 'paper', board), 'Report');
  assert.equal(citationLabel(board.benchmark, board.url), 'Report');
  assert.equal(citationLabel(board.benchmark, board.url + '?another'), 'Paper');
});

test('a changed or ambiguous Google sentence needs fresh review', () => {
  const sample = 'On TrustyWebBench v1.8, Helium beats Hydrogen (1.5%) by scoring 7.5%.';
  for (const bad of ['', sample, sample + sample, sample.replace('1.8', '1.7'), '<template>' + sample + '</template>']) {
    assert.throws(() => trustyRows(bad), /Review the TrustyWebBench/);
  }
});
