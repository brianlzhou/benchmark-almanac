import test from 'node:test';
import assert from 'node:assert/strict';
import { measureGroups, measureLabel, type BoardMeasure } from '../../src/lib/measure-groups.ts';

const score: BoardMeasure = { name: 'Score', key: 'score', unit: '%', group: 'Headline' };
const part = (key: string, partGroup?: string): BoardMeasure => ({ name: key, key, unit: '%', group: 'Parts', partGroup });

test('measure groups collect interleaved columns without changing the default order or direction', () => {
  const cols = [score, part('Counting', 'Suite'), part('BinFill', 'Task'), { ...part('Errors', 'Suite'), better: 'lower' as const }, part('Positions', 'Task')];
  const before = structuredClone(cols);
  const groups = measureGroups(cols);
  assert.deepEqual(groups.map(({ title, items }) => [title, items.map(m => m.key)]), [
    ['Headline', ['score']], ['Suite', ['Counting', 'Errors']], ['Task', ['BinFill', 'Positions']],
  ]);
  assert.equal(groups[1].items[1].better, 'lower');
  assert.deepEqual(cols, before);
});

test('ungrouped parts and other measures keep their own headings even if a source uses the same words', () => {
  const other: BoardMeasure = { ...part('cost'), group: 'Other measures' };
  const groups = measureGroups([score, part('Overall'), part('Test', 'Other measures'), part('Extra'), other]);
  assert.deepEqual(groups.map(({ title, items }) => [title, items.length]), [
    ['Headline', 1], ['Parts', 2], ['Other measures', 1], ['Other measures', 1],
  ]);
  assert.deepEqual(measureGroups([]), []);
  assert.equal(measureLabel(score), 'Score');
  assert.equal(measureLabel(part('Overall')), 'Overall');
});

test('the same measure name in two source groups has two distinct labels', () => {
  assert.equal(measureLabel(part('Accuracy', 'Zero-shot')), 'Zero-shot / Accuracy');
  assert.equal(measureLabel(part('Accuracy', 'Few-shot')), 'Few-shot / Accuracy');
});
