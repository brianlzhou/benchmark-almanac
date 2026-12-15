import assert from 'node:assert/strict';
import test from 'node:test';
import { boardLabel, citationLabel, fixedSource, fixedTitle } from '../../src/lib/fixed-sources.ts';

const axis = 'spatial-agent-index';
const article = 'https://www.axisspatial.com/blog/same-model-different-harness';
const paper = 'https://arxiv.org/abs/2507.11538';
const fixed = (url: string) => ({ static: 'paper' as const, url });

test('only the reviewed fixed board and exact citation get the report label', () => {
  for (const [id, url] of [
    [axis, article],
    ['spatial-intelligence-index', 'https://www.axisspatial.com/blog/geospatial-ai-benchmark#first-results'],
    ['predibench', 'https://github.com/PresageLabs/PrediBench/blob/7599973b807463b67f17bf2ffa3d44b0872e9229/predibench-frontend-react/src/content/about.md#results'],
    ['interactive-avatar-benchmark', 'https://newmeasure.ai/interaction-arena'],
    ['cursorbench', 'https://cursor.com/blog/composer-2'],
    ['babylm-challenge', 'https://github.com/babylm/submissions2023/blob/1c01b60e2c66afccda03482cc4dc77385cf69434/model_summary.csv'],
    ['cohere-north-internal-evals', 'https://cohere.com/blog/command-a-plus'],
    ['ifscale', 'https://distylai.github.io/IFScale/'],
    ['cognition-codesearch-eval', 'https://cognition.com/blog/swe-grep'],
    ['duetbench-2', 'https://decagon.ai/blog/duetbench-2'],
    ['instinct-next-edit', 'https://blog.continue.dev/instinct/'],
    ['cortex-analyst-multi-turn-snowflake', 'https://web.archive.org/web/20260720041822/https://www.snowflake.com/en/blog/engineering/cortex-analyst-multi-turn-conversations-support/'],
    ['parse-document-financial-tables-snowflake', 'https://web.archive.org/web/20260718215859/https://www.snowflake.com/en/blog/engineering/enterprise-scale-document-ai/'],
  ]) {
    const board = Object.freeze(fixed(url));
    assert.equal(fixedSource(id, board), 'report');
    assert.equal(boardLabel(id, 'paper', board), 'Report');
    assert.equal(fixedSource(id + '-2', board), 'paper');
    assert.equal(fixedSource(id, fixed(url + '?other')), 'paper');
    assert.equal(fixedSource(id, { url }), undefined);
    assert.equal(board.static, 'paper');
  }
});

test('true papers, missing boards and unreviewed files preserve their labels', () => {
  assert.equal(fixedSource(axis), undefined);
  assert.equal(boardLabel(axis, 'none'), 'No board');
  assert.equal(boardLabel(axis, 'live', { url: article }), 'Live');
  for (const url of [paper, 'https://github.com/a/b/blob/main/paper.md', 'https://example.org/results.csv']) {
    assert.equal(fixedSource(axis, fixed(url)), 'paper');
    assert.equal(boardLabel(axis, 'paper', fixed(url)), 'Paper');
  }
});

test('the catalog citation and the results citation identify different works', () => {
  assert.equal(citationLabel('ifscale', paper), 'Paper');
  assert.equal(citationLabel('instinct-next-edit', 'https://blog.continue.dev/instinct/'), 'Report');
  assert.equal(citationLabel(axis, 'https://www.axisspatial.com/arena/methodology/agent-index#v1-19-october-2026-to-13-november-2026'), 'Methodology');
  assert.equal(citationLabel(axis, paper), 'Paper');
});

test('credits use the benchmark name with one article', () => {
  assert.equal(fixedTitle('The BabyLM Challenge', 'report'), 'the BabyLM Challenge report');
  assert.equal(fixedTitle('PrediBench', 'report'), 'the PrediBench report');
  assert.equal(fixedTitle('IFScale', 'paper'), 'the IFScale paper');
});
