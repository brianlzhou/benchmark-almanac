import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { challengeResults, readChallenge } from '../../leaderboards/clarification-challenge.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';
import { scoreValues } from '../score-precision.ts';
import { storedKinds } from '../feed-fields.ts';

const day = '2026-11-21';
const header = 'track,algorithm,model,tds,pass_at_1,ndcg,clarification_rate,over_asking_rate,avg_cost_usd,team,date,evaluated_at,submission_url,is_baseline,';
const repo = 'https://github.com/serval-uni-lu/clarification-competition/tree/main/clarify/';
function csv(final: boolean) {
  const entries = [
    ['LLMClarification', .40, .20], ['Okanagan', .58, .32], ['ClarifyGPT', .51, .43],
    ['Alpha', .81, .40], ['Beta', .80, .41], ['Gamma', .79, .42], ['Delta', .79, .49],
    ['Unranked', .58, .31], ['Equal', .58, .32],
  ] as const;
  const lines = entries.map(([name, score, ndcg], i) => {
    const base = i < 3;
    const link = repo + (base ? 'baselines/' : 'algorithms/') + name + '.py';
    const values = ['main', name, 'openai/gpt-4.1-mini', score, .92, ndcg, .87, 0,
      '0.0004728820779220779', base ? '' : '"Team, Two"', day, day + 'T17:01:02+00:00', link, base];
    return values.concat(final ? ['', 'True', 0.015, 0.015] : ['true', '']).join(',');
  });
  return [header + (final ? 'status,confirmed,tds_std,ndcg_std' : 'confirmed,status'), ...lines].join('\r\n');
}
const final = csv(true);
const dev = csv(false);

test('the competition compares systems on one model and keeps both sources distinct', () => {
  const { rows, tables } = challengeResults(final, dev.replace('0.81,', '0.11,'), day);
  const [validation, variation] = tables['clarification-challenge'];
  assert.equal(board.harnesses, 'system');
  assert.equal(new Set(rows.map(r => r.harness)).size, 9);
  assert.ok(rows.every(r => board.aliases?.[r.model] === 'gpt-4-1-mini'));
  assert.equal(rows[0].setting, 'Organizer baseline');
  assert.equal(rows[3].submitter, 'Team, Two');
  assert.equal(rows[3].link, repo + 'algorithms/Alpha.py');
  assert.equal(rows[3].date, day);
  assert.deepEqual(scoreValues(rows[3], false), {
    score: .81, cost: 0.0004728820779220779,
    metrics: { pass: 92, ndcg: .40, clarify: 87, overAsk: 0, place: 1, tdsStd: .015, ndcgStd: .015 },
  });
  assert(storedKinds(rows).has('uncertainty'));
  assert.equal(validation.rows[3].values[0], .11);
  assert.deepEqual(variation.rows[3].values, [.015, .015]);
  assert.equal(variation.source, board.feed);
  assert.notEqual(variation.source, validation.source);
  assert.ok(Object.values(tables).flat().every(t => t.rows.every(row => !row.model)));
  checkMeasureTables(tables, new Set([board.benchmark]), new Set());
});

test('ties use both deviations against each group leader and exclude baselines', () => {
  const { rows, tables } = challengeResults(final, dev, day);
  assert.deepEqual(rows.map(r => r.metrics?.place ?? null), [null, null, null, 1, 1, 3, 2, null, 4]);
  assert.deepEqual(tables['clarification-challenge'][0].rows.map(r => r.values.at(-1)), [null, null, null, 1, 2, 4, 3, null, 5]);
});

test('invalid fields or identity changes reject the whole snapshot', () => {
  for (const [part, bad] of [
    ['track,', 'split,'], ['main,', 'single,'], ['Alpha,', 'Beta,'], ['gpt-4.1-mini', 'other'],
    ['0.81,', ','], ['0.92,', '1.1,'], ['0.81,', '0.93,'], ['0.87,', 'NaN,'],
    ['0.0004728820779220779', '-2'], ['2026-11-21T', '2026-11-22T'],
    ['github.com/', 'github.com.invalid/'], ['baselines/', 'algorithms/'], ['Okanagan,', 'Unknown,'],
    [',true,', ',false,'], ['"Team, Two"', ''], [',Alpha,', ',Alpha,extra,'],
  ]) {
    assert(final.includes(part) && dev.includes(part), part);
    assert.throws(() => challengeResults(final.replaceAll(part, bad), dev, day), part);
    assert.throws(() => challengeResults(final, dev.replaceAll(part, bad), day), part);
  }
  assert.throws(() => challengeResults(final.replace(',True,', ',False,'), dev, day));
  assert.throws(() => challengeResults(final.replace(',0.015', ',-1'), dev, day));
  assert.throws(() => challengeResults(final, dev.replace(',true,', ',false,'), day));
  assert.throws(() => challengeResults(dev, final, day));
});

test('a sealed or changed competition stops before any result requests', async () => {
  for (const config of [{}, { private_results_published: false, multiple_tracks_enabled: false },
    { private_results_published: true, multiple_tracks_enabled: true }]) {
    const calls: string[] = [];
    await assert.rejects(readChallenge(async url => { calls.push(url); return JSON.stringify(config); }, day), /availability/);
    assert.equal(calls.length, 1);
    assert.ok(calls[0].endsWith('/data/competition.json'));
  }
  const flags = { private_results_published: true, multiple_tracks_enabled: false };
  await assert.rejects(readChallenge(async () => JSON.stringify(flags), day), /rank rules/);
  const config = JSON.stringify({ ...flags, faq: [
    { answer: 'mean TDS, then mean nDCG. both metrics tie with standard deviation' },
    { answer: 'Organizer baselines are never ranked. below the strongest baseline' },
  ] });
  await assert.rejects(readChallenge(async url => url.endsWith('.json') ? config : url === board.feed ? final : dev, day), /roster/);
});
