import test from 'node:test';
import assert from 'node:assert/strict';
import { aopsBundleUrl, aopsRows } from '../../leaderboards/liveaopsbench.ts';
function fixture() {
  const difficulty = ['Middle School', 'High School', 'College', 'High School Olympics', 'Others'];
  const names = ['A', 'B'];
  return {
    date_marks: [Date.UTC(2024, 0, 1), ...Array.from({ length: 12 }, (_, i) => Date.UTC(2024, i + 1, 0))],
    models: names.map((model_name) => ({
      model_name,
      model_repr: model_name,
      release_date: 1669881600000,
    })),
    performances: names
      .flatMap((model) =>
        Array.from({ length: 12 }, (_, i) => ({
          question_id: String(i),
          model,
          date: Date.UTC(2024, i, 1, 8),
          difficulty: difficulty[i % 5],
          'pass@1': model === 'A' && i < 4 ? 100 : 0,
          platform: 'AOPS24',
        })),
      )
      .reverse(),
  };
}
function script(x: ReturnType<typeof fixture>) {
  return (
    "throw 1;JSON.parse('" +
    JSON.stringify({
      performances: x.performances,
      date_marks: x.date_marks,
      models: x.models,
    }) +
    "')"
  );
}
test('LiveAoPSBench discovers one same-site bundle and ignores commented tags', () => {
  const tag = '<script defer src="./static/js/main.123abc.js"></script>';
  assert.equal(aopsBundleUrl('<!--' + tag + '-->' + tag), 'https://livemathbench.github.io/static/js/main.123abc.js');
  for (const page of ['', tag + tag, tag.replace('./', 'https://example.com/'), tag.replace('123abc', '../other')])
    assert.throws(() => aopsBundleUrl(page), /LiveAoPSBench/);
});
test('LiveAoPSBench takes a full-year mean and keeps the initial date filter separate', () => {
  const rows = aopsRows(script(fixture()));
  assert.deepEqual(
    rows.map((r) => [
      r.model,
      r.score,
      r.metrics?.questions,
      r.metrics?.Jan,
      r.metrics?.defaultView,
      r.metrics?.middle,
      r.date,
    ]),
    [
      ['A', 33.3, 12, 100, 0, 33.3, undefined],
      ['B', 0, 12, 0, 0, 0, undefined],
    ],
  );
});
test('LiveAoPSBench rejects duplicate and missing cells and altered source keys', () => {
  for (const change of [
    (x: ReturnType<typeof fixture>) => {
      x.performances.pop();
    },
    (x: ReturnType<typeof fixture>) => {
      x.performances[0].question_id = x.performances[1].question_id;
    },
    (x: ReturnType<typeof fixture>) => {
      x.performances[0].date += 1;
    },
    (x: ReturnType<typeof fixture>) => {
      x.performances[0].difficulty = 'Others';
    },
    (x: ReturnType<typeof fixture>) => {
      x.performances[0]['pass@1'] = 1;
    },
    (x: ReturnType<typeof fixture>) => {
      x.performances[0].platform = 'other';
    },
    (x: ReturnType<typeof fixture>) => {
      x.models[1].model_repr = 'A';
    },
    (x: ReturnType<typeof fixture>) => {
      x.date_marks.pop();
    },
  ]) {
    const x = fixture();
    change(x);
    assert.throws(() => aopsRows(script(x)), /LiveAoPSBench/);
  }
  assert.throws(() => aopsRows(script(fixture()) + script(fixture())), /LiveAoPSBench/);
});
