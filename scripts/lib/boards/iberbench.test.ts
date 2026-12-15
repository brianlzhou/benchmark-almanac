import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { iberRows } from '../../leaderboards/iberbench.ts';

const general = [
  'Basque',
  'Catalan',
  'Costa Rica',
  'Cuba',
  'English',
  'Galician',
  'Mexico',
  'Peru',
  'Portuguese',
  'Spain',
  'Spanish',
  'Spanish Mixed',
  'Uruguay',
];
const tasks: Record<string, string[]> = {
  'Spanish Mixed': [
    'Sentiment and Emotion Analysis',
    'Toxicity and Harmful Language Detection',
    'Prejudice and Discrimination Detection',
    'Machine Generated Text Detection and Attribution',
    'Irony and Sarcasm Detection',
    'Mental Health Detection',
    'Stance Detection',
    'Paraphrase Detection',
    'Author Profiling',
    'Fake News Detection',
    'Humor Detection',
    'Question Answering',
    'Commonsense Reasoning',
    'Reading Comprehension',
    'Topic Classification',
    'Linguistic Acceptability',
    'Textual Entailment',
    'Proficiency Evaluation',
    'Text Summarization',
    'Lexical Analysis',
    'Language Identification',
  ],
  'Costa Rica': ['Sentiment and Emotion Analysis'],
  Mexico: [
    'Sentiment and Emotion Analysis',
    'Toxicity and Harmful Language Detection',
    'Irony and Sarcasm Detection',
    'Paraphrase Detection',
    'Author Profiling',
  ],
  Peru: ['Sentiment and Emotion Analysis'],
  Uruguay: ['Sentiment and Emotion Analysis'],
  Spain: ['Sentiment and Emotion Analysis', 'Irony and Sarcasm Detection'],
  Cuba: ['Irony and Sarcasm Detection'],
  Portuguese: [
    'Toxicity and Harmful Language Detection',
    'Machine Generated Text Detection and Attribution',
    'Paraphrase Detection',
    'Question Answering',
    'Reading Comprehension',
    'Text Summarization',
  ],
  Basque: [
    'Sentiment and Emotion Analysis',
    'Machine Generated Text Detection and Attribution',
    'Stance Detection',
    'Question Answering',
    'Commonsense Reasoning',
    'Reading Comprehension',
    'Topic Classification',
    'Textual Entailment',
    'Intent Classification',
    'Proficiency Evaluation',
  ],
  Catalan: [
    'Machine Generated Text Detection and Attribution',
    'Stance Detection',
    'Paraphrase Detection',
    'Question Answering',
    'Commonsense Reasoning',
    'Reading Comprehension',
    'Linguistic Acceptability',
    'Textual Entailment',
    'Text Summarization',
  ],
  Galician: [
    'Machine Generated Text Detection and Attribution',
    'Paraphrase Detection',
    'Question Answering',
    'Linguistic Acceptability',
    'Textual Entailment',
  ],
  English: ['Machine Generated Text Detection and Attribution'],
};
function csv(columns: string[], detail = false) {
  const rows = Array.from({ length: 24 }, (_, i) => {
    const id = detail ? 23 - i : i;
    return [
      i + 1,
      'group/test-' + id,
      id === 0 ? '🟢 Pretrained' : '💬 Chat',
      (id + 1) * 1000000000,
      60 - i,
      ...columns.map((_, k) => id + k),
    ].join(',');
  });
  return '\uFEFFRank,model_name,model_type,num_parameters,Mean,' + columns.join(',') + '\r\n' + rows.join('\r\n');
}
const main = csv(general);
const tabs = Object.fromEntries(Object.entries(tasks).map(([lang, cols]) => [lang, csv(cols, true)]));
test('IberBench retains both aggregation methods and joins all 12 language exports by model', () => {
  const rows = iberRows(main, tabs);
  assert.equal(rows.length, 24);
  assert.equal(Object.keys(board.parts ?? {}).length, 88);
  const row = rows[0];
  assert.equal(row.model, 'group/test-0');
  assert.equal(row.score, 60);
  assert.equal(row.params, 1);
  assert.equal(row.setting, 'Pretrained');
  assert.equal(row.metrics?.basque, 0);
  assert.equal(row.metrics?.basque_mean, 37);
  assert.equal(row.metrics?.spanish_mixed, 11);
  assert.equal(row.metrics?.spanish_mixed_language, 20);
  assert.equal(row.metrics?.english_generated, 0);
  assert.equal(rows.at(-1)?.metrics?.portuguese_summary, 28);
  assert.equal(Object.keys(row.metrics ?? {}).length, 89);
});
test('IberBench rejects missing, stale and misidentified downloads', () => {
  assert.throws(() => iberRows(main, { ...tabs, Galician: '' }), /missing language/);
  assert.throws(() => iberRows(main, { ...tabs, Catalan: tabs.Basque }), /changed columns/);
  assert.throws(() => iberRows(main, { ...tabs, Spain: tabs.Spain.replace('test-23', 'test-22') }), /duplicate model/);
  assert.throws(() => iberRows(main, { ...tabs, Peru: tabs.Peru.replace('test-23', 'test-34') }), /inconsistent model/);
  assert.throws(
    () => iberRows(main, { ...tabs, Cuba: tabs.Cuba.replace('24000000000', '34000000000') }),
    /inconsistent model/,
  );
  assert.throws(() => iberRows(main.split('\r\n').slice(0, -1).join('\n'), tabs), /Incomplete/);
});
test('IberBench rejects malformed scores, rank mismatches and invalid model metadata', () => {
  assert.throws(() => iberRows(main.replace(',60,0,', ',60,,'), tabs), /invalid Basque/);
  assert.throws(() => iberRows(main.replace(',60,0,', ',60,110,'), tabs), /invalid Basque/);
  assert.throws(() => iberRows(main.replace(',60,0,', ',41,0,'), tabs), /rank/);
  assert.throws(() => iberRows(main.replace('1000000000', '0'), tabs), /parameter count/);
  assert.throws(() => iberRows(main.replace('Pretrained', 'Mixed'), tabs), /model type/);
  const revised = tabs.English.replace(',60,23', ',60,NaN');
  assert.throws(() => iberRows(main, { ...tabs, English: revised }), /invalid Machine Generated/);
});
