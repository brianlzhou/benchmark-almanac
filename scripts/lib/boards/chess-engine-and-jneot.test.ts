import assert from 'node:assert/strict';
import { test } from 'node:test';
import chess from '../../leaderboards/chess-engine-benchmark-steve-maughan.ts';
import exam from '../../leaderboards/jneot-2025.ts';

test('Chess keeps the author’s unpublished engine notice tied to its own row', async t => {
  const models = ['Claude Fable 5', 'Claude Fable 5.1', 'Claude Fable 5.2', 'Claude Sonnet 5', 'Claude Sonnet 5.5',
    'Claude Opus 5', 'Claude Opus 5.5', 'Claude Haiku 5.5', 'Astra 6', 'Astra 6.3', 'Gemini 4 Neon'];
  const original = [
    '| Engine | Model | Elo | 95% CI | Games | Score | Repository |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...models.map((model, i) => {
      const repo = model === 'Astra 6.3' ? 'not yet published' : '[repo-' + i + '](https://github.com/stevemaughan/repo-' + i + ')';
      return '| ' + model + ' chess 24hrs | ' + model + ' | 1800 | ±8 | 500 | 45.2% | ' + repo + ' |';
    }),
  ].join('\n');
  let source = original;
  t.mock.method(globalThis, 'fetch', async () => new Response(source));
  const rows = await chess.fetch();
  assert.equal(rows.length, 11);
  assert.equal(rows[9].link, chess.url);
  assert.equal(rows[0].link, 'https://github.com/stevemaughan/repo-0');
  assert.deepEqual([rows[0].low, rows[0].high, rows[0].trials], [1792, 1808, 500]);
  for (source of [original.replace('not yet published', 'unknown'), original.replace('/repo-0)', '/repo-1)'),
    original.replace('Astra 6.3 chess', 'Other chess'), original.replace('45.2%', '101%'),
    original.split('\n').slice(0, -1).join('\n'), original + '\n\n' + original]) {
    await assert.rejects(chess.fetch(), /engine|chess/i);
  }
});

test('JNEOT retains each interval with its own model and question format', async t => {
  const header = ['OpenAI o3', 'GPT4.5', 'Claude 3.7', 'Gemini 2.5'].map(name => '<th>' + name + '</th>').join('');
  const body = ['All questions', 'Text-only questions', 'Visually-based questions'].map((name, i) => {
    const cells = [0, 1, 2, 3].map(j => {
      const score = 70 + i * 5 + j;
      return '<td><p>' + score + '.0</p><p>(' + (score - 1) + '.5–' + (score + 1) + '.5)</p></td>';
    });
    return '<tr><td>' + name + '</td>' + cells.join('') + '</tr>';
  }).join('');
  const original = '<table-wrap id="Tab2">Correct response rates (%) and 95% CIs of the four LLMs' +
    '<tr>' + header + '</tr>' + body + '</table-wrap>';
  let source = original;
  t.mock.method(globalThis, 'fetch', async () => new Response(source));
  const rows = await exam.fetch();
  assert.deepEqual(rows.map(r => r.score), [70, 71, 72, 73]);
  assert.deepEqual([rows[1].low, rows[1].high], [70.5, 72.5]);
  assert.deepEqual(rows[2].metrics, { textOnly: 77, visuallyBased: 82, textLow95: 76.5,
    textHigh95: 78.5, visualLow95: 81.5, visualHigh95: 83.5 });
  for (source of [original.replace('69.5', '71.5'), original.replace('GPT4.5', 'Other'),
    original.replace('Tab2', 'Tab3'), original.replace('79.5–81.5', ''), original + original]) {
    await assert.rejects(exam.fetch(), /JNEOT/);
  }
});
