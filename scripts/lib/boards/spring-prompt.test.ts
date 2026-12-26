import test from 'node:test';
import assert from 'node:assert/strict';
import { tables } from '../html.ts';
import { fields as bullet } from '../../leaderboards/springprompt-bulletbench.ts';
import { failures } from '../../leaderboards/springprompt-catalogbench.ts';
import { fields as decks } from '../../leaderboards/springprompt-deckbench.ts';
import { fields as writing } from '../../leaderboards/spring-prompt-writingbench.ts';
import { agrees, join, parseRelease, row, selectTable, source, stats, type Group } from './spring-prompt.ts';

const publication = {
  licence: 'Creative Commons Attribution 4.0 International (CC BY 4.0)',
  licence_url: 'https://creativecommons.org/licenses/by/4.0/',
  attribution: 'Spring Prompt (springprompt.com)',
  release: '2026-12-26-4110ddf6f7d6',
  releases_url: 'https://springprompt.com/data/releases.json',
};
const elo = {
  benchmark: 'bulletbench', metric: '10p1.ladder_elo', metric_name: 'BulletBench Lightning 10+1: ladder Elo',
  unit: 'ladder Elo', direction: 'higher', model: 'lab-model', model_name: 'Model', developer: 'Lab',
  configuration: 'Model', observed_on: '2026-10-19', served_by: 'OpenRouter', reasoning_effort: 'provider default',
  judge: '', tasks: '', products: '', repeats: '', value: -12, ci_low: -21, ci_high: -3,
};
const schema = { '10p1': { title: 'BulletBench Lightning 10+1', fields: { ladder_elo: bullet.ladder_elo } } };
function input(results = [elo]) {
  return { ...publication, source_url: source('bulletbench').url, results };
}
const scope = parseRelease('bulletbench', input(), schema).scopes['10p1'];
function grid(score: string, label = 'Model', slug = 'lab-model') {
  return tables('<table><tr><th>#</th><th>Model</th><th>Rating</th></tr>' +
    '<tr><td>1</td><td><a href="/models/' + slug + '">' + label + '</a></td><td>' + score + '</td></tr></table>');
}
const headers = '#|Model|Rating';

test('signed Lightning and Deck ratings keep both ends of a negative interval', () => {
  for (const score of ['−12 −21–−3', '-12 -21--3', '-12 -21 - -3']) {
    const result = row(join(selectTable(grid(score), headers), scope)[0].g);
    assert.deepEqual([result.score, result.low, result.high], [-12, -21, -3]);
  }
  const deck = { ...elo, benchmark: 'deckbench', metric: 'rating', metric_name: 'DeckBench: deck rating',
    unit: 'rating', tasks: '6', judge: 'GPT-6.1 Sol, Claude Opus 5.5 and Gemini 3.1 Pro, by majority', value: 2.5, ci_high: 6 };
  const d = parseRelease('deckbench', { ...publication, source_url: source('deckbench').url, results: [deck] },
    { '': { title: 'DeckBench', fields: { rating: decks.rating } } });
  const result = row(join(selectTable(grid('3 −21–6'), headers), d.scopes[''])[0].g);
  assert.deepEqual([result.score, result.low, result.high], [2.5, -21, 6]);
  for (const score of ['-12', '12 21–3', '-12 -21–3', '-12 -21–-3 extra']) {
    assert.throws(() => join(selectTable(grid(score), headers), scope));
  }
});

test('review publication, schema, date, sample, effort and interval changes', () => {
  for (const patch of [{ licence: 'CC0' }, { attribution: '' }, { source_url: 'https://example.org' },
    { release: '2026-11-31-4110ddf6f7d6' }, { release: '2026-10-18-000000000000' }]) {
    assert.throws(() => parseRelease('bulletbench', { ...input(), ...patch }, schema));
  }
  for (const patch of [{ metric: '10p1.other' }, { unit: 'rating' }, { direction: 'lower' }, { tasks: '6' },
    { observed_on: '2026-11-31' }, { served_by: 'unknown' }, { reasoning_effort: 'low' }, { judge: 'unknown' },
    { ci_low: 0 }, { ci_high: -22 }, { ci_high: Infinity }, { value: NaN }]) {
    assert.throws(() => parseRelease('bulletbench', input([{ ...elo, ...patch }]), schema));
  }
  assert.throws(() => parseRelease('bulletbench', input([elo, elo]), schema));
  assert.throws(() => parseRelease('bulletbench', input([elo, { ...elo, model: 'another-lab' }]), schema));
  assert.throws(() => parseRelease('bulletbench', input([elo, { ...elo, developer: 'Other' }]), schema));
  assert.throws(() => parseRelease('bulletbench', input(), { '10p1': { ...schema['10p1'], fields: bullet } }));
});

test('match exact model, setting and score without assigning ambiguous rows by table order', () => {
  const second = { ...elo, configuration: 'Model (low reasoning)', reasoning_effort: 'low', ci_low: -26 };
  const settings = parseRelease('bulletbench', input([elo, second]), schema).scopes['10p1'];
  const first = selectTable(grid('-12 -21–-3'), headers);
  const low = selectTable(grid('-12 -26–-3', second.configuration), headers);
  assert.deepEqual(join([...low, ...first], settings).map(x => x.g.effort), ['low', 'provider default']);
  assert.throws(() => join(first, settings));
  assert.throws(() => join([...first, ...first], settings));
  assert.throws(() => join(selectTable(grid('-12 -21–-3', 'Model', 'another-lab'), headers), scope));
  const repeat = parseRelease('bulletbench', input([elo, { ...elo, observed_on: '2026-11-04' }]), schema);
  assert.throws(() => join(first, repeat.scopes['10p1']));
  assert.throws(() => selectTable(grid('-12 -21–-3'), '#|Model|Accuracy'));
  assert.throws(() => selectTable([...grid('1'), ...grid('2')], headers));
});

test('dated MiniMax observations keep the old bare identity and distinguish zero from missing prices', () => {
  const flash: Group = { ...scope.groups[0], slug: 'minimax-minimax-m3-1-flash', label: 'MiniMax M3.1 Flash' };
  assert.equal(row(flash, '2026-10-19').setting, undefined);
  assert.equal(row(flash, '2026-11-04').setting, 'Observed 2026-10-19');
  assert.throws(() => row({ ...flash, date: '2026-11-05' }, '2026-10-19'));
  assert.equal(row(flash).metrics?.reportedZeroCost, undefined);
  const freeOrUnknown = row({ ...flash, v: { ...flash.v, cost: 0 } });
  assert.equal(freeOrUnknown.cost, undefined);
  assert.equal(freeOrUnknown.metrics?.reportedZeroCost, 0);
  assert.equal(row({ ...flash, v: { ...flash.v, cost: 0.01042 } }).cost, 0.01042);
  assert.ok(agrees('−$205,001', -205000.61));
  assert.ok(!agrees('1,2', 12));
  assert.ok(!agrees('–', 0));
});

test('WritingBench keeps fourteen secondary interval endpoints beside their percentages', () => {
  const labels = stats(writing);
  const endpoints = Object.keys(labels).filter(k => /(?:Low|High)$/.test(k));
  assert.equal(endpoints.length, 14);
  for (const key of endpoints) {
    assert.equal(labels[key].unit, '%');
    assert.equal(labels[key].better, undefined);
  }
  assert.equal(labels.fixEffect.unit, 'score');
  assert.equal(writing.human_rate_fix[0], 'humanFix');
  assert.equal(writing.ready_rate_fix[0], 'readyFix');
});

test('CatalogBench keeps published failure counts separate from the total percentage', () => {
  const cell = (t: string) => ({ text: 'Failed outputs', attrs: {}, html: '<a class="flag" title="' + t + '">Failed outputs</a>' });
  const title = 'invalid JSON (raw line breaks inside text): 50 of 168 attempts; invalid JSON: 4 of 168 attempts';
  const v = { failedOutputs: 32.14 };
  failures(cell(title), v, 3);
  assert.deepEqual(v, { failedOutputs: 32.14, invalidJsonLineBreaks: 50, invalidJson: 4, failureAttempts: 168 });
  for (const t of [title.replace('50', '49'), title.replace('168', '56'), title.replace('invalid JSON', 'new reason')]) {
    assert.throws(() => failures(cell(t), { failedOutputs: 32.14 }, 3));
  }
  assert.throws(() => failures({ ...cell(title), html: '' }, { failedOutputs: 32.14 }, 3));
});

test('an unrecognized dimension or mismatched release reopens review', () => {
  const pinned_url = 'https://springprompt.com/data/releases/' + publication.release + '/bulletbench/results.json';
  const read = (fields: object) => parseRelease('bulletbench', { ...input(), ...fields }, schema);
  assert.deepEqual(read({ pinned_url }), read({}));
  for (const extra of [{ version: 2 }, { releases_url: null }, { pinned_url: pinned_url.replace('bulletbench', 'deckbench') },
    { results: [{ ...elo, subset: 'new' }] }, { results: [{ ...elo, system: 'alternate' }] }]) {
    assert.throws(() => read(extra), /Review Spring Prompt/);
  }
});
