import test from 'node:test';
import assert from 'node:assert/strict';
import { readWellLogBench } from '../../leaderboards/welllogbench.ts';

// Model, context, then (rank, Qwen4, GPT-5) for public60, private40 and overall.
// The card changes the order of the models across splits.
const points = `
GPT-5.6_Luna Full 1 70.9 71.8 1 70.3 70.9 1 70.7 71.4
DeepSeek_V4.1_Flash Full 2 67.7 67.4 3 67.7 67.6 2 67.7 67.4
WellLogLLM-27B DFS 3 67.6 67.0 2 67.8 66.9 3 67.7 66.9
Kimi-K2.6 Full 4 65.8 65.0 4 66.5 65.7 4 66.1 65.3
WellLogLLM-7B DFS 5 65.6 66.6 5 65.0 66.6 5 65.3 66.6
Qwen3.8-27B Full 6 64.5 65.7 7 63.9 64.8 6 64.2 65.4
Gemini_2.5_Pro Full 7 63.7 65.8 6 64.5 66.1 7 64.0 65.9
Gemini_3.8_Flash Full 8 62.8 62.9 8 62.9 62.9 8 62.9 62.9
WellLogLLM-3.7B DFS 9 62.0 64.6 9 61.7 64.7 9 61.9 64.6
Gemma_4_31B_IT Full 10 60.0 60.2 10 60.0 60.1 10 60.0 60.1
Qwen3.5-27B_base Full 11 57.0 58.1 11 57.1 58.2 11 57.1 58.1
K2-Horizon-7B_base DFS 12 56.6 57.9 12 55.7 56.6 12 56.2 57.4
Qwen3.5-27B_base DFS 13 54.6 56.2 13 54.6 56.5 13 54.6 56.3
K2-Horizon-3.7B_base DFS 14 49.3 54.4 14 48.8 54.0 14 49.1 54.2
`.trim().split('\n').map(line => line.split(' '));
const table = (offset: number) => [
  '| Rank | Model | Context | Qwen4 judge | GPT-5 judge (paper) |',
  '|---|---|---|---|---|',
  ...points.slice().sort((a, b) => Number(a[offset]) - Number(b[offset])).map(row =>
    '| ' + [row[offset], row[0].replaceAll('_', ' '), row[1], '**' + row[offset + 1] + '**', row[offset + 2]].join(' | ') + ' |'),
].join('\n');
const card = [
  'license: cc-by-4.0', '# WellLogBench', 'Version revised_5 (December 2026)',
  '## Leaderboard', 'Overall score (0–100), ranked by the Qwen4 judge within each split.',
  '### Public split (public60, 646 questions)', table(2),
  '### Private split (private40, 429 questions)', table(5),
  '### Full benchmark (1,075 questions)', table(8),
  '**Full** = the full structured context, **DFS** = Dynamic Feature Selection.',
  'Qwen3.8-27B is scored on the 1,053 questions it answered.',
  '**Qwen4-35B-A3B** and the previous reference answers (revised_4)',
  '## Scoring', 'Overall = 0.4·RA + 0.2·Trust + 0.2·Style + 0.2·RQ',
].join('\n\n');
const parse = (source: string) => readWellLogBench(source, '2026-12-17', name =>
  name === 'Qwen3.8-27B' ? 'qwen-3-8-27b' : undefined);

test('WellLogBench joins models by context and keeps the two judges separate', () => {
  const { rows, tables } = parse(card.replaceAll('\n', '\r\n'));
  assert.equal(rows.length, 13);
  const [paper, partial, oldPartial] = tables.welllogbench;
  assert.equal(paper.rows.length, 13);
  assert.deepEqual(paper.rows[1].values, [67.4, 67.4, 67.6]);
  assert.deepEqual(rows[1].metrics, { public60: 67.7, private40: 67.7 });
  assert.equal(rows[1].score, 67.7);
  assert.deepEqual(rows.filter(r => r.model === 'Qwen3.5-27B base').map(r => [r.setting, r.score]), [
    ['Full context', 57.1], ['Dynamic feature selection (DFS)', 54.6],
  ]);
  assert(!rows.some(r => r.model === 'Qwen3.8-27B'));
  assert(!paper.rows.some(r => r.label === 'Qwen3.8-27B'));
  assert.deepEqual([partial, oldPartial].map(t => t.rows.map(r => [r.model, ...r.values])), [
    [['qwen-3-8-27b', 64.2, 64.5, 63.9]], [['qwen-3-8-27b', 65.4, 65.7, 64.8]],
  ]);
  assert.equal(3 * rows.length + tables.welllogbench.flatMap(t => t.rows).flatMap(r => r.values).length, 84);
});

test('WellLogBench cross-checks the optional split summary and rejects unknown revisions', () => {
  const summary = '| Splits | **public60**: 646 questions with reference answers · **private40**: 429 questions, reference answers held out for the leaderboard |';
  assert.equal(parse(summary + '\n' + card).rows.length, 13);
  for (const invalid of [summary.replace('646', '647'), summary.replace('429', '428'), summary + '\n' + summary]) {
    assert.throws(() => parse(invalid + '\n' + card), /split summary/);
  }
  assert.throws(() => parse(card.replace('Version revised_5 (December 2026)', '')), /identity/);
});

test('WellLogBench stops on new partial runs, denominator changes and judge changes', () => {
  for (const [before, after] of [
    ['1,053', '1,075'], ['429 questions', '400 questions'], ['646 questions', '654 questions'],
    ['1,075 questions', '1,073 questions'], ['revised_4', 'revised_5'], ['revised_5', 'revised_6'],
    ['Qwen4-35B-A3B', 'Qwen5'], ['GPT-5 judge (paper)', 'GPT-5 judge'], ['0.4·RA', '0.5·RA'],
    ['## Scoring', 'Another model answered 1,050 questions.\n\n## Scoring'],
    ['the full structured context', 'a short context'], ['## Leaderboard', '## Leaderboard\n## Leaderboard'],
  ]) assert.throws(() => parse(card.replace(before, after)), /Review WellLogBench/, before);
});

test('WellLogBench detects row loss, identity swaps, rank conflicts and numeric drift', () => {
  for (const [before, after] of [
    [table(5), table(5).split('\n').slice(0, -1).join('\n')],
    [table(2), table(2) + '\n\n' + table(2)], ['| 2 | DeepSeek', '| 1 | DeepSeek'],
    ['Qwen3.5-27B base | DFS', 'Qwen3.5-27B base | Full'], ['WellLogLLM-7B', 'WellLogLLM-8B'],
    ['70.9', '100.1'], ['70.9', '70.9%'], ['70.9', ''], ['70.9', '70.8'], ['71.8', '71.7'],
  ]) assert.throws(() => parse(card.replace(before, after)), /Review WellLogBench/, before);
});

test('WellLogBench accepts new complete Qwen4 runs without assigning the retired judge a score', () => {
  const newer = (offset: number) => table(offset).replace(/^\| (\d+) \|/gm, (_, rank) => '| ' + (Number(rank) + 1) + ' |')
    .replace('| 2 |', '| 1 | Next | Full | **84.3** | — |\n| 2 |');
  const updated = [2, 5, 8].reduce((s, n) => s.replace(table(n), newer(n)), card);
  const { rows, tables } = parse(updated);
  assert.equal(rows.length, 14);
  assert.equal(rows[0].model, 'Next');
  assert.equal(rows[0].score, 84.3);
  assert.equal(tables.welllogbench[0].rows.length, 13);
  for (const wrong of [
    updated.replace(newer(2), table(2)), updated.replace('Next', 'Another'), updated.replace('84.3', '—'),
    updated.replace('—', '90.0'), updated.replace('71.8', '—'), updated.replace('## Scoring', 'Next answered a subset.\n## Scoring'),
  ]) assert.throws(() => parse(wrong), /Review WellLogBench/);
});
