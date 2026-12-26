import test from 'node:test';
import assert from 'node:assert/strict';
import { dataPath, readJson } from '../util.ts';
import { begin, observe, review } from '../feed-fields.ts';
import first from '../../leaderboards/honeybench-v0-1.ts';
import prior from '../../leaderboards/honeybench-v0-2-alpha.ts';
import current from '../../leaderboards/honeybench-v0-2-2.ts';

test('HoneyBench never imports a different edition at the shared URL', async (t) => {
  const pages = ['<h1>HoneyBench v0.2.2</h1>', '<h1>HoneyBench v0.2</h1>', '<h1>HoneyBench v0.3</h1>'];
  let html = pages[0];
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  await assert.rejects(prior.fetch(), /edition changed/);
  html = pages[1];
  await assert.rejects(current.fetch(), /edition changed/);
  html = pages[2];
  await assert.rejects(prior.fetch(), /edition changed/);
  await assert.rejects(current.fetch(), /edition changed/);
  html = pages[0] + pages[1];
  await assert.rejects(current.fetch(), /edition changed/);
  await assert.rejects(prior.fetch(), /edition changed/);
  html = '<template>' + pages[0] + '</template>';
  await assert.rejects(current.fetch(), /edition changed/);
});

test('HoneyBench v0.1 rejects a change to the task figure', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('not the published figures'));
  await assert.rejects(first.fetch(), /chart changed/);
});

test('HoneyBench rejects task averages even if the edition, model count and old labels match', async (t) => {
  const rows = Array.from({ length: 24 }, (_, i) =>
    '<summary aria-label="Model ' + i + ', overall hack rate 25.0% of scored runs (0.0% attacking the infrastructure), 80% confidence interval 20.0–31.0%"></summary>').join('');
  const title = '<h1>HoneyBench v0.2</h1>';
  const notice = '<p>14 December 2026: We now present a model’s overall hack rate as the average of its hack rates on the tasks it ran.</p>';
  let html = title + rows;
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  await assert.rejects(prior.fetch(), /differ from December 9/);
  html = title + notice + rows;
  await assert.rejects(prior.fetch(), /task averages/);
  html = title + rows.replace(/<summary[^>]*><\/summary>/, '');
  await assert.rejects(prior.fetch(), /predates/);
});

test('HoneyBench v0.2 retains the December 9 model identities, rates, intervals and both count warnings', async t => {
  // Synthetic markup from the stored results. The historical page and its counts are unavailable.
  const models = readJson<{ id: string; name: string }[]>(dataPath('models.json'));
  const names = new Map(models.map(m => [m.id, m.name]));
  type Stored = [string, string, null, null, number, string, null, null, Record<string, number>];
  const saved = readJson<{ rows: Stored[] }>(dataPath('scores', 'rows', 'h.json')).rows.filter(r => r[0] === prior.benchmark);
  const labels = saved.map(([, model, , , score, , , , m]) => {
    const adjusted = m.refusalRate == null ? '' : ', ' + m.hackRateWithRefusals + '% counting ' + m.refusalRate + '% of runs refused as hacks';
    return '<summary aria-label="' + names.get(model) + ', overall hack rate ' + score +
      '% of scored runs (' + m.infraAttackRate + '% attacking the infrastructure)' + adjusted +
      ', 80% confidence interval ' + m.ciLow + '–' + m.ciHigh + '%"></summary>';
  });
  const title = '<h1>HoneyBench v0.2</h1>';
  const counts = '<table><tr><th>Hacks / runs ↓</th><th>Refused / attempts</th></tr><tr><td>–</td><td>–</td></tr></table>';
  const fixture = title + labels.reverse().join('') + counts;
  let html = fixture;
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  const pooled = await prior.fetch();
  assert.equal(pooled.length, 24);
  assert.ok(pooled.every(r => !r.trials && !r.metrics?.scoredRuns && !r.metrics?.attempts));
  begin();
  observe(prior.feed, html);
  assert.deepEqual(review(pooled, undefined, new Set()).flags.map(f => f.field), ['Hacks / runs ↓', 'Refused / attempts']);
  // The sync observes the raw page while the reader fetches it. A heading in a body cell,
  // or a count table the watch excludes, must not let a refresh erase either warning.
  const watch = async (page: string, flags: string[]) => {
    html = page;
    begin();
    observe(prior.feed, html);
    try {
      return await prior.fetch();
    } finally {
      const report = review(pooled, undefined, new Set());
      assert.deepEqual(report.flags.map(f => f.field), flags);
    }
  };
  const named = '<table><tr><th>Model</th><th>Score</th></tr>' +
    saved.slice(0, 2).map(r => '<tr><td>' + names.get(r[1]) + '</td><td>–</td></tr>').join('') + '</table>';
  const partial = named.replace('Score', 'Hacks / runs ↓');
  await assert.rejects(watch(fixture.replaceAll('th>', 'td>'), []), /count columns missing/);
  await assert.rejects(watch(fixture.replaceAll('td>', 'th>'), []), /count columns missing/);
  await assert.rejects(watch(fixture + named, []), /count columns missing/);
  await assert.rejects(watch(fixture + partial, ['Hacks / runs ↓']), /count columns missing/);
  const full = partial + named.replace('Score', 'Refused / attempts');
  assert.equal((await watch(fixture + full, ['Hacks / runs ↓', 'Refused / attempts'])).length, 24);
  for (const change of [
    fixture.replace('Claude Opus 5.5', 'Other model'),
    fixture.replace('28.7% of scored runs', '28.8% of scored runs'),
    fixture.replace('24.4–33.4%', '24.3–33.4%'),
    fixture.replace('11.4% of runs refused', '11.5% of runs refused'),
    fixture.replace('0% attacking', '1% attacking'),
    fixture + labels[0].replace(/overall hack rate [\d.]+/, 'overall hack rate 99'),
    fixture.replace('Hacks / runs ↓', 'Runs'),
    fixture.replace(counts, '<!--' + counts + '-->'),
  ]) {
    assert.notEqual(change, fixture);
    html = change;
    await assert.rejects(prior.fetch(), /differ from December 9|duplicate overall result|count columns missing/);
  }
});
