import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderArxivAbstract } from './arxiv-spellings.ts';
import { dataPath, readJson } from './util.ts';

const catalog = readJson<Record<string, { text: string }>>(dataPath('abstracts.json'));
const paper = '2608.09374v1';
const token = '\\benchmark';
const name = 'CircuitReason-1k';
const original = catalog['circuitreason-1k'].text.replaceAll(name, token);

test('the reviewed arXiv abstract restores both names once', () => {
  const rendered = renderArxivAbstract(paper, original);
  assert.equal(rendered.split(name).length - 1, 2);
  assert.equal(rendered, original.replaceAll(token, name));
  assert.equal(renderArxivAbstract(paper, rendered), rendered);
});

test('a matching command does not identify a paper or a revision', () => {
  for (const id of ['2509.05215v3', '2608.09374v2', '2608.09374', '2608.09374v10', '2608.09374v1v2']) {
    assert.equal(renderArxivAbstract(id, original), original);
  }
});

test('longer commands, changed text and new spellings pass through', () => {
  for (const s of ['\\benchmarkname', '\\benchmark2', '\\benchmark_suffix', 'CircuitReason-2k']) {
    const changed = original.replace(token, s);
    assert.equal(renderArxivAbstract(paper, changed), changed);
  }
  const changed = original + ' Revised.';
  assert.equal(renderArxivAbstract(paper, changed), changed);
});
