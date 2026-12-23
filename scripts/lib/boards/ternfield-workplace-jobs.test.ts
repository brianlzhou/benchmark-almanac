import test from 'node:test';
import assert from 'node:assert/strict';
import board, { retainTernfield, ternfieldResults } from '../../leaderboards/ternfield-workplace-jobs.ts';
import { scoreValues } from '../score-precision.ts';

const day = '2026-12-23';
function page(n = 8) {
  const headings = ['Rank', 'Model', 'Rating', 'Passed', 'Rank range', 'Jobs passed 4 times in 5',
    'Declined', 'Cost per attempt', 'Time per attempt', 'Released'];
  const rows = Array.from({ length: n }, (_, i) => {
    const data = [2100 - i, i ? '0 of 50' : '32 of 32', '1 to 3', i ? '0 of 10' : '6 of 7',
      i ? 1 : 0, i ? '—' : '$0.012345', i ? '0.0 min' : '4.0 min', '1 December 2026'];
    return '<tr><td>' + (i + 1) + '</td><th scope="row"><a href="/models/m-' + i + '">Model&nbsp;' + i +
      '</a></th>' + data.map(v => '<td>' + v + '</td>').join('') + '</tr>';
  });
  const table = '<table><tr>' + headings.map(h => '<th>' + h + '</th>').join('') + '</tr>' + rows.join('') + '</table>';
  return '<p class="totals">' + n + ' models, 15 jobs at five simulated workplaces, ' + (32 + 50 * (n - 1)) +
    ' counted attempts. Updated 23 December 2026.</p>' +
    '<section aria-labelledby="modes-heading">' + table.replace('2100', '9999') + '</section>' +
    '<section aria-labelledby="code-heading"><h2 id="code-heading">Code mode, 15 jobs</h2>' + table + '</section>' +
    '<a href="/research/job-panel-2026-12/attempts.csv">CSV</a>' +
    '<a href="/research/job-panel-2026-12/ternfield-workplace-jobs-2026-12.pdf">PDF</a>';
}

test('Ternfield reads only the code-mode panel and preserves denominators, releases, rank percentiles and missing costs', () => {
  const { rows, headline } = ternfieldResults(page(), day);
  assert.equal(rows.length, 8);
  assert.match(headline, /2026-12 panel on 2026-12-23/);
  assert.deepEqual(rows[0], {
    model: 'Model 0', score: 2100, setting: 'Code mode, public layouts', reportedRelease: '2026-12-01', trials: 32,
    metrics: { rank: 1, passed: 32, rankP05: 1, rankP95: 3, jobsPassingFour: 6, jobsRun: 7,
      declined: 0, costPerAttempt: 0.012345, minutesPerAttempt: 4 },
  });
  assert.deepEqual(scoreValues(rows[0], false, board.exactMetrics), { score: 2100, metrics: rows[0].metrics, cost: null });
  assert.equal(rows[1].metrics.passed, 0);
  assert.equal(rows[1].metrics.declined, 1);
  assert.equal(rows[1].metrics.minutesPerAttempt, 0);
  assert.equal(Object.hasOwn(rows[1].metrics, 'costPerAttempt'), false);
  assert.deepEqual(ternfieldResults(page(), day, headline).rows, rows);
});

test('Ternfield rejects panel, edition, date, layout and count drift', () => {
  const html = page();
  for (const [from, to] of [
    ['job-panel-2026-12/attempts', 'job-panel-2027-01/attempts'], ['job-panel-', 'old-panel-'],
    ['code-heading', 'other-heading'], ['Code mode, 15 jobs', 'Code mode, 14 jobs'],
    ['8 models', '9 models'], ['382 counted', '381 counted'], ['23 December', '22 December'],
    ['23 December', '24 December'], ['1 December', '31 November'], ['1 December', '25 December'],
    ['Rank range', 'Rating range'], ['<td>2100</td>', ''], ['2100', '—'], ['2100', '1999'],
    ['Model&nbsp;0', '—'], ['Model&nbsp;1', 'Model&nbsp;0'], ['m-1"', 'm-0"'], ['32 of 32', '33 of 32'], ['32 of 32', '32 / 32'],
    ['1 to 3', '3 to 1'], ['1 to 3', '1 to 9'], ['6 of 7', '5 of 4'], ['0 of 10', '1 of 10'],
    ['0 of 50', '50 of 50'], ['$0.012345', '0.012345'], ['4.0 min', '4.0 s'],
  ]) {
    assert.ok(html.includes(from));
    assert.throws(() => ternfieldResults(html.replaceAll(from, to), day), /Ternfield/, from);
  }
  const newer = ternfieldResults(html.replace('23 December', '24 December'), '2026-12-24');
  assert.throws(() => ternfieldResults(html, '2026-12-24', newer.headline), /update date/);
  assert.throws(() => ternfieldResults(page(7), day), /coverage/);
  assert.throws(() => ternfieldResults(html + html, day), /version/);
});

test('Ternfield permits growth and refitting but retains previous named and unlisted measurements', () => {
  const { rows } = ternfieldResults(page(9), day);
  const first = rows[0], last = rows[7];
  const prior: Parameters<typeof retainTernfield>[1] = {
    rows: [[board.benchmark, 'id0', first.setting, null, 2000, null, null, null,
      { ...first.metrics, rank: 2 }, { reportedRelease: first.reportedRelease, trials: first.trials }]],
    others: [[board.benchmark, last.model, last.setting, null, 1900, null, null, null,
      last.metrics, { reportedRelease: last.reportedRelease, trials: last.trials }]],
  };
  const resolve = (model: string) => model === first.model ? { id: 'id0' } : null;
  retainTernfield(rows, prior, resolve);
  assert.throws(() => retainTernfield(rows, prior, () => ({ id: 'id0' })), /identity/);
  assert.throws(() => retainTernfield(rows.slice(1), prior, resolve), /lost/);
  assert.throws(() => retainTernfield(rows.filter(r => r !== last), prior, resolve), /lost/);
  for (const change of [{ trials: 31 }, { reportedRelease: day }, { metrics: { ...first.metrics, jobsRun: 6 } },
    { metrics: { ...first.metrics, passed: 31 } }, { metrics: { ...first.metrics, minutesPerAttempt: 5 } },
    { metrics: Object.fromEntries(Object.entries(first.metrics).filter(([k]) => k !== 'costPerAttempt')) }]) {
    const changed = structuredClone(rows);
    Object.assign(changed[0], change);
    assert.throws(() => retainTernfield(changed, prior, resolve), /lost/);
  }
});
