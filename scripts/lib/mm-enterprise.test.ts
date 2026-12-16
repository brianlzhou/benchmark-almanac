import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { parseMMEnterprise } from '../leaderboards/mmenterprise-bench.ts';

function example() {
  const count = (n: number, correct: number) => ({ n, correct, accuracy: Number((100 * correct / n).toFixed(2)) });
  const per_task = {
    Extraction: count(268, 181), Attribution: count(80, 49), Computation: count(310, 180), Comparison: count(212, 100),
    Interpretation: count(232, 136), 'Cross-source': count(212, 77), Temporal: count(212, 69), Unanswerability: count(87, 57),
  };
  const per_category = { 'Evidence Reasoning': count(1102, 646), 'Conflict Resolution': count(424, 146), Unanswerability: count(87, 57) };
  const per_answer_status = { answerable: count(1526, 792), unanswerable: count(87, 57) };
  const judge = 'gpt-5.6-luna';
  const conditions = Array.from({ length: 60 }, (_, i) => {
    const model = 'model-' + Math.floor(i / 6);
    const unsupported = i === 59 ? 33 : 0;
    return {
      ...count(1613, 849), per_task, per_category, per_answer_status, unsupported, graded: 1613 - unsupported,
      label: model, model, model_id: model + '-v1', retriever: i % 6 < 3 ? '2b' : '8b', k: [10, 50, 100][i % 3],
    };
  });
  const categories = { ER: per_category['Evidence Reasoning'], CR: per_category['Conflict Resolution'], UNS: per_category.Unanswerability };
  const rates = (data: Record<string, { accuracy: number }>) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.accuracy]));
  const rows = conditions.map(b => ({
    id: 'paper_' + b.model + '_' + b.retriever + '_k' + b.k, model: b.label, date: '2026-10-20',
    source: 'paper', organization: 'Authors', judge, hidden: false, link: 'https://example.org/board',
    setting: 'Released retrieval ' + b.retriever.toUpperCase() + ' · k=' + b.k, notes: 'Baseline (' + b.model_id + ')',
    missing: b.unsupported, overall: b.accuracy, counts: { overall: { n: 1613, correct: 849 }, tasks: per_task, categories },
    tasks: rates(per_task), answerability: rates(per_answer_status), categories: rates(categories),
  }));
  const release = { n_questions: 1613, judge, conditions };
  return { release, rows, read: () => parseMMEnterprise(rows.map(r => JSON.stringify(r)).join('\n'), release) };
}

test('MMEnterprise reads all six retrieval settings even when the README shows only one', () => {
  assert.match(board.feed, /leaderboard-results\/raw\/main\/results\.jsonl$/);
  const { rows, read } = example();
  rows.reverse();
  const scores = read();
  assert.equal(scores.length, 60);
  assert.equal(new Set(scores.map(r => r.setting)).size, 6);
  assert.ok(scores.every(s => s.score === 84900 / 1613 && s.metrics?.reported === 52.63 && s.date === '2026-10-20' && s.metrics?.questions === 1613));
  assert.equal(scores[0].metrics?.unsupported, 33);
  assert.equal(scores[0].metrics?.graded, 1580);
  assert.equal(scores[0].metrics?.['categories.ER.correct'], 646);
  assert.equal(scores[0].metrics?.['tasks.Attribution'], 61.25);
  assert.equal(scores[0].metrics?.['tasks.Temporal.reported'], 32.55);
  assert.equal(scores[0].metrics?.['tasks.Temporal']?.toFixed(1), '32.5');
  assert.equal(scores[0].metrics?.['answerability.answerable.n'], 1526);
  assert.equal(Object.keys(scores[0].metrics!).length, 58);
});

test('MMEnterprise keeps a complete submission apart and omits hidden entries', () => {
  const { rows, read } = example();
  rows.push({ ...rows[1], id: 'submission', model: 'A separate run', source: 'community', setting: 'Own retrieval' });
  rows.push({ ...rows[0], hidden: true, id: 'removed' });
  const result = read();
  assert.equal(result.length, 61);
  assert.equal(result.at(-1)?.setting, 'Own retrieval');
  assert.equal(result.at(-1)?.metrics?.unsupported, undefined);
});

test('MMEnterprise rejects truncated feeds, setting changes, denominator changes and ambiguous checkpoints', () => {
  const invalid: ((f: ReturnType<typeof example>) => void)[] = [
    f => { f.rows.pop(); },
    f => { f.rows[0].hidden = true; },
    f => { f.rows[0].setting = 'Oracle context'; },
    f => { f.rows[0].judge = 'different judge'; },
    f => { f.rows[0].notes = 'Baseline (new version)'; },
    f => { f.rows[0].counts.overall.n--; },
    f => { f.rows[0].counts.tasks.Temporal.n++; },
    f => { f.rows[0].overall = 52.64; },
    f => { f.rows[0].tasks.Extraction = 70; },
    f => { f.rows[0].categories.CR = 70; },
    f => { f.rows[0].answerability.answerable = 70; },
    f => { f.rows[0].missing++; },
    f => { f.rows.push(f.rows[0]); },
    f => { f.release.conditions[1].k = 10; },
    f => { f.release.conditions[0].model_id = 'different'; },
    f => { f.release.conditions[0].graded--; },
    f => { f.release.n_questions--; },
  ];
  for (const mutate of invalid) {
    const fixture = example();
    mutate(fixture);
    assert.throws(fixture.read, /MMEnterprise-Bench/);
  }
});
