import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citedText, countText, humanWho, scoreText } from '../../src/lib/fact-text.ts';

test('counts keep their noun and the paper’s hedge', () => {
  assert.equal(countText({ n: 198, unit: 'questions' }), '198 questions');
  assert.equal(countText({ n: 10000, unit: 'evaluation items', approx: 'over' }), 'Over 10,000 evaluation items');
  assert.equal(countText({ n: 18 }), '18');
  assert.equal(countText({ n: 29, approx: 'about' }), 'About 29');
});

test('scores read in the paper’s unit', () => {
  assert.equal(scoreText({ score: 64.8, unit: '%' }), '64.8%');
  assert.equal(scoreText({ score: 93.4, unit: 'F1' }), '93.4 F1');
  assert.equal(scoreText({ score: 61.3, unit: 'score' }), '61.3');
  assert.equal(scoreText({ score: 41, unit: '% mAP' }), '41% mAP');
});

test('the people behind a human score', () => {
  assert.equal(humanWho('experts'), 'experts');
  assert.equal(humanWho('experts', 12), '12 experts');
  assert.equal(humanWho('unstated'), '');
  assert.equal(humanWho('unstated', 40), '40 people');
  assert.equal(humanWho('authors', 3), 'the authors');
});

test('citation counts shorten past ten thousand', () => {
  assert.equal(citedText(0), '0');
  assert.equal(citedText(4298), '4,298');
  assert.equal(citedText(69531), '69.5K');
  assert.equal(citedText(250000), '250K');
});

import { licenseText, paramsText, tokensText } from '../../src/lib/fact-text.ts';

test('parameter and token counts read the way makers write them', () => {
  assert.equal(paramsText(73308285952), '73.3B');
  assert.equal(paramsText(8021025280), '8B');
  assert.equal(paramsText(135000000), '135M');
  assert.equal(paramsText(1200000000000), '1.2T');
  assert.equal(tokensText(131072), '128K');
  assert.equal(tokensText(128000), '128K');
  assert.equal(tokensText(200000), '200K');
  assert.equal(tokensText(1048576), '1M');
  assert.equal(tokensText(1000000), '1M');
  assert.equal(tokensText(2000000), '2M');
  assert.equal(tokensText(32768), '32K');
  assert.equal(tokensText(512), '512');
});

test('license ids read as names', () => {
  assert.equal(licenseText('apache-2.0'), 'Apache 2.0');
  assert.equal(licenseText('MIT'), 'MIT');
  assert.equal(licenseText('Llama 3.1 Community License'), 'Llama 3.1 Community License');
  assert.equal(licenseText('llama3.1'), 'Llama 3.1 Community License');
  assert.equal(licenseText('cc-by-nc-nd-4.0'), 'CC BY-NC-ND 4.0');
  assert.equal(licenseText('jamba-open-model-license'), 'jamba-open-model-license');
});
