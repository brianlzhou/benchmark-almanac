import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesProductReport, productReportsFor } from '../../src/lib/product-analytics.ts';
import type { Card } from '../../src/lib/types.ts';

test('product pages keep separate lab measures, zero and the document unit without assigning an app by name', () => {
  const doc: Card = {
    id: 'doc', model: 'deep-research', lab: 'openai', date: '2025-02-25', kind: 'system-card',
    results: [
      { benchmark: 'a', score: 0, unit: '%', measure: 'manual' },
      { benchmark: 'a', score: null, unit: '%' },
      { benchmark: 'a', score: 98, unit: '%', measure: 'synthetic' },
      { benchmark: 'b', score: 50, unit: '%', mixedHarnesses: true },
      { benchmark: 'b', score: 50, unit: '%', harnessId: 'different' },
    ],
  };
  const post: Card = {
    ...doc, id: 'post', date: '2025-02-02', kind: 'launch',
    results: [{ benchmark: 'b', score: 12.345, unit: 'index', harnessId: 'openai-deep-research' }],
  };
  const app = { ...doc, id: 'app', model: 'chatgpt-agent', results: [{ benchmark: 'c', score: 99.5, unit: '%' }] };
  const other = { ...app, id: 'other', model: 'ChatGPT Agent' };
  const cards = [post, doc, app, other];
  const product = { id: 'openai-deep-research', harnessId: 'openai-deep-research' };
  assert.equal(matchesProductReport(undefined, doc.model, doc.results[0]), false);
  assert.equal(matchesProductReport(product, 'ChatGPT Agent', doc.results[0]), false);
  assert.equal(matchesProductReport(product, doc.model, doc.results[0]), true);
  assert.equal(matchesProductReport(product, doc.model, doc.results[1]), false);
  assert.equal(matchesProductReport(product, doc.model, doc.results[3]), false);
  assert.equal(matchesProductReport(product, doc.model, doc.results[4]), false);
  assert.deepEqual(productReportsFor(product, cards), [
    { card: doc, result: doc.results[0] },
    { card: doc, result: doc.results[2] },
    { card: post, result: post.results[0] },
  ]);
  assert.deepEqual(productReportsFor({ id: 'chatgpt' }, cards), [{ card: app, result: app.results[0] }]);
  assert.deepEqual(productReportsFor({ id: 'other' }, cards), []);
  assert.deepEqual(cards.map((c) => c.id), ['post', 'doc', 'app', 'other']);
});
