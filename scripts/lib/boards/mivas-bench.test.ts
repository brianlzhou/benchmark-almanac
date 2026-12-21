import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import board from '../../leaderboards/mivas-bench.ts';

const muse = { name: 'Muse Realtime Voice (Ember: max)', slug: 'meta-muse-realtime-voice-ember-max',
  runtime: 'muse-realtime-voice@ember-max', model: 'muse-realtime-voice-1.0' };
const live = { name: 'GPT-Live-1.2 (Astra: medium)', slug: 'openai-gpt-live-1.2-astra-medium',
  runtime: 'gpt-live-1@v1-2-astra63-medium', model: 'gpt-live-1.2 + gpt-6.3-astra' };
const link = 'https://research.getbluejay.ai/benchmarks/mivas/model-harnesses/';
const harness = `<h2>${muse.name}</h2><p>Speech-to-speech · ${muse.model}</p><h3>What the model is</h3>
  <p>Meta ${muse.model} delegates to a backend, here muse-ember-1.1 through the Responses API at reasoning effort max, the highest.</p>`;

function fixture(t: TestContext) {
  const input = { teams: [live, muse], harness };
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url === link + muse.slug) return new Response(input.harness);
    assert.equal(url, board.feed);
    const singles = Array.from({ length: 14 }, (_, i) => ({ name: 'Solo ' + i, slug: 's' + i, runtime: 'r' + i, model: 'm' + i }));
    const environments = [...input.teams, ...singles].map(r => ({ ...r, by_industry: {},
      cross_industry: { metrics: { pass_power_5: r === live ? 83.8 : 63.9, pass_at_1: r === live ? 93 : 86.7 }, by_difficulty: {} } }));
    return new Response('self.__next_f.push([1,' + JSON.stringify(JSON.stringify({ environments })) + '])');
  });
  return input;
}

test('MIVAS keeps the team labels, settings, participants and scores without inferring dates', async t => {
  fixture(t);
  const [gpt, meta, solo] = await board.fetch();
  assert.deepEqual(meta, { model: muse.name, models: [muse.model, 'muse-ember-1.1'], score: 63.9, trials: 5,
    link: link + muse.slug, metrics: { passAt1: 86.7 } });
  assert.deepEqual(gpt, { model: live.name, models: ['gpt-live-1.2', 'gpt-6.3-astra'], score: 83.8, trials: 5,
    link: link + live.slug, metrics: { passAt1: 93 } });
  assert.equal(solo.models, undefined);
});

test('MIVAS rejects missing, duplicate or changed teams before assigning scores', async t => {
  const input = fixture(t);
  for (const [team, other] of [[muse, live], [live, muse]]) {
    for (const replacement of [[], [team, team], ...Object.keys(team).map(k => [{ ...team, [k]: 'changed' }])]) {
      input.teams = [other, ...replacement];
      await assert.rejects(board.fetch(), /Changed MIVAS team/);
    }
  }
});

test('MIVAS requires the public harness to confirm one Muse backend and its effort', async t => {
  const input = fixture(t);
  for (const changed of ['', harness.replace(muse.name, 'Other'), harness.replace('1.1', '1.0'),
    harness.replace('effort max', 'effort low'), harness + '<p>muse-ember-1.2</p>']) {
    input.harness = changed;
    await assert.rejects(board.fetch(), /Changed MIVAS Muse harness/);
  }
});
