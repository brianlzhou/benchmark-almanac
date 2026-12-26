import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { pausedBoard, pausedURL } from '../../../src/lib/source-pauses.ts';
import board, { scoreRows } from '../../leaderboards/springprompt-score.ts';

const parts = ['CatalogBench', 'DeckBench', 'SurveyBench', 'ROASBench', 'BulletBench'];
function synthetic(i: number) {
  const score = i === 0 ? 92.5 : i === 1 ? 92.3 : 90 - i;
  return {
    rank: i < 2 ? 1 : i + 1, model: 'lab-model-' + i, model_name: 'Model ' + i, developer: 'Lab',
    score, benchmarks: i ? 5 : 4, of: 5, catalogbench: score, deckbench: score, surveybench: score,
    roasbench: i ? score : null, bulletbench: score,
  };
}
type Sample = ReturnType<typeof synthetic>;
function table(rows: Sample[]) {
  const cells = (values: unknown[]) => values.map(v => '<td>' + v + '</td>').join('');
  return '<table><tr>' + cells(['#', 'Model', 'Score', 'Coverage', 'Percentile on each benchmark']) + '</tr>' +
    rows.map((r, i) => '<tr id="' + r.model + '">' + cells([
      r.rank + (i < 2 ? '=' : ''), '<a href="/models/' + r.model + '">' + r.model_name + '</a> ' + r.developer,
      Math.floor(r.score), r.benchmarks + ' of 5 benchmarks',
      parts.map(label => {
        const value = r[label.toLowerCase() as keyof Sample];
        return label + ' ' + (value === null ? '–' : Math.floor(Number(value)));
      }).join(' '),
    ]) + '</tr>').join('') + '</table>';
}

const sample = Array.from({ length: 44 }, (_, i) => synthetic(i));
const html = table(sample);

test('preserves the downloaded decimal, public whole points, tied rank and absent benchmark', () => {
  const rows = scoreRows(sample, html);
  assert.equal(rows.length, 44);
  assert.equal(rows[0].score, 92.5);
  assert.equal(rows[0].link, 'https://springprompt.com/score#lab-model-0');
  assert.deepEqual(rows[0].metrics, {
    rank: 1, displayedScore: 92, benchmarks: 4, of: 5,
    catalogbench: 92.5, deckbench: 92.5, surveybench: 92.5, bulletbench: 92.5,
  });
  assert.equal(rows[1].metrics!.rank, 1);
  assert.equal(rows[2].metrics!.rank, 3);
  assert.equal(rows[0].setting, undefined);
  assert.equal(rows[0].date, undefined);
  const extended = [...sample, synthetic(44)];
  extended[44] = { ...extended[44], score: 0, bulletbench: 0, deckbench: 0, catalogbench: 0, roasbench: 0, surveybench: 0 };
  assert.equal(scoreRows(extended, table(extended))[44].metrics!.surveybench, 0);
});

test('refuses malformed scores, lost components and changes to task or model identity', () => {
  for (const change of [
    { score: null }, { score: '92.5' }, { score: 92.51 }, { rank: 2 }, { benchmarks: 5 }, { of: 6 },
    { model: 'unrelated' }, { developer: 'Someone else' }, { writingbench: 90 }, { bulletbench: null },
    { catalogbench: -1 }, { surveybench: 101 }, { deckbench: NaN }, { setting: 'new' },
  ]) assert.throws(() => scoreRows([{ ...sample[0], ...change }, ...sample.slice(1)], html), /Spring Prompt Score/);
  assert.throws(() => scoreRows(sample, html.replace('Model 0', 'New model')), /identity/);
  assert.throws(() => scoreRows(sample, html.replace('CatalogBench 92', 'CatalogBench 90')), /disagree/);
  assert.throws(() => scoreRows(sample, html.replace('ROASBench –', 'ROASBench 0')), /missing/);
  assert.throws(() => scoreRows(sample, html.replace('Score', 'Cost')), /standings/);
  const short = sample.slice(0, -1);
  assert.throws(() => scoreRows(short, table(short)), /missing scores/);
  assert.throws(() => scoreRows(sample, table(short)), /standings/);
  assert.throws(() => scoreRows(sample, html + html), /standings/);
  const twin = [sample[0], sample[0], ...sample.slice(2)];
  assert.throws(() => scoreRows(twin, table(twin)), /ambiguous/);
  const lost = sample.map((r, i) => i === 2 ? { ...r, roasbench: null, benchmarks: 4 } : r);
  assert.throws(() => scoreRows(lost, table(lost)), /lost component/);
});

test('the mixed leaderboard stays link-only and the separate first-party files stay open', () => {
  const root = 'https://springprompt.com';
  for (const path of ['/leaderboard', '/leaderboard/', '/leaderboard?method=overall', '/leaderboard#models'])
    assert.ok(pausedBoard({ url: root + path, feed: board.feed }));
  assert.ok(pausedURL('https://WWW.SpringPrompt.com./leaderboard'));
  assert.ok(!pausedBoard(board));
  for (const path of ['/data', '/data/score.json', '/score', '/benchmarks/bulletbench', '/benchmarks/catalogbench',
    '/benchmarks/deckbench', '/benchmarks/roasbench', '/benchmarks/surveybench', '/benchmarks/writingbench'])
    assert.ok(!pausedURL(root + path));
  assert.ok(!pausedURL('https://example.org/leaderboard'));
});
