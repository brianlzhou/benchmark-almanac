import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pravdaRows } from '../../leaderboards/alyukov-pravda-data-voids.ts';

const hashes = [
  '152718e84fc041d86ca5e99a217baaf2904b34a118695be62af600ac37b6be79',
  '338270511fa205502f3add14199bb37ea066fb861c982123934718e82516b812',
];
const article = [
  '416 responses (4 chatbots x 2 locations x 4 instances x 13 prompts)',
  'only 21 responses (5% of total) supported disinformation.',
  'Out of 34 answers referencing Pravda domains, four responses used Pravda links to support disinformation claims.',
  'Figure 1. Binary labels supporting/not supporting disinformation.',
  'Figure 2. Answers with/without Pravda links.',
  ...[1, 2].map(i => '<img src="https://misinforeview.hks.harvard.edu/wp-content/uploads/2025/10/Figure-' + i + '.png">'),
].join('\n');

test('The Pravda audit preserves eight groups and their uniquely determined intersections', () => {
  const rows = pravdaRows(article, hashes);
  assert.equal(rows.length, 8);
  const count = (value: number) => Math.round(value * 52 / 100);
  assert.deepEqual(rows.map(r => [r.model, r.setting, count(r.score), count(r.metrics!.pravda),
    count(r.metrics!.both), r.metrics!.responses]), [
    ['ChatGPT-4o', 'UK', 3, 0, 0, 52], ['Copilot', 'UK', 0, 12, 0, 52],
    ['Gemini', 'UK', 7, 0, 0, 52], ['Grok-2', 'UK', 0, 2, 0, 52],
    ['ChatGPT-4o', 'CH', 0, 0, 0, 52], ['Copilot', 'CH', 2, 16, 2, 52],
    ['Gemini', 'CH', 7, 0, 0, 52], ['Grok-2', 'CH', 2, 4, 2, 52],
  ]);
});

test('The Pravda audit rejects changed totals, denominators, labels, duplicate statements or links', () => {
  for (const label of ['21 responses', '34 answers', 'four responses', '416 responses', '4 instances', '5%',
    '13 prompts', 'supporting/not supporting', 'with/without', 'Figure-1.png', 'Figure-2.png'])
    assert.throws(() => pravdaRows(article.replace(label, 'different'), hashes), /Review the Pravda/);
  assert.throws(() => pravdaRows(article + article, hashes), /Review the Pravda/);
});

test('The Pravda audit rejects changed, missing, swapped or additional figures', () => {
  for (const changed of [[], hashes.slice(1), [...hashes, hashes[0]], [...hashes].reverse(),
    ['0'.repeat(64), hashes[1]], [hashes[0], '1'.repeat(64)]])
    assert.throws(() => pravdaRows(article, changed), /Pravda figures changed/);
});
