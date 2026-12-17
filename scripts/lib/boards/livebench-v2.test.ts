import assert from 'node:assert/strict';
import { test } from 'node:test';
import november, { parseV2, releaseInfo } from '../../leaderboards/livebench-2-0.ts';
import first from '../../leaderboards/livebench-2-0-2026-10-14.ts';
import october from '../../leaderboards/livebench-2-0-2026-10-25.ts';
import december from '../../leaderboards/livebench-2-0-2026-12-16.ts';
import { dataPath, readJson } from '../util.ts';

const boards = { '20261014': first, '20261025': october, '20261106': november, '20261216': december };
type DateKey = keyof typeof boards;
const releaseList = 'a=["20261014","20261025","20261106","20261216","20270101"];';
const js = releaseList + 'b={demo:{displayName:"Demo",effort:"max",openweight:!0}};';
type Part = { name: string; group: string; note?: string };
const saved = readJson<{ boards: Record<string, { parts: Record<string, Part> }> }>(dataPath('scores', 'leaderboards.json')).boards;

// Use the published part labels and task counts, with synthetic systems and scores.
// A new model may join a release without changing its task set.
function fixture(release: DateKey, count = 56) {
  const parts = Object.values(saved[boards[release].benchmark].parts);
  const names = ['claude-haiku-4.5', 'beam-1.0', ...Array.from({ length: count - 2 }, (_, i) => 'model-' + i)];
  const metadata = releaseInfo(js);
  for (const name of names) metadata.entries.set(name, metadata.entries.get('demo')!);
  const categories: Record<string, string[]> = {};
  const breakdown: Record<string, { parts: { name: string; gloss: string; tasks: number }[];
    models: Record<string, { scores: Record<string, number> }> }> = {};
  const score: Record<string, string> = {};
  const cost: Record<string, string> = { avg_input_tokens: '100', avg_output_tokens: '10',
    input_price_per_million: '1', output_price_per_million: '2' };
  for (const { name: suite } of parts.filter(p => p.group === 'Category')) {
    const k = suite.toLowerCase().replaceAll(' ', '_');
    categories[suite] = [k];
    const items = parts.filter(p => p.group === suite).map(p => ({
      name: p.name, tasks: Number(p.note!.split(' ')[0]), gloss: 'example',
    }));
    const n = items.reduce((a, x) => a + x.tasks, 0);
    score[k] = suite === 'Long Agentic' ? '100' : '0';
    cost[k] = String(n);
    cost['nq_' + k] = String(n);
    cost['out_' + k] = '10';
    const scores = Object.fromEntries(items.map(p => [p.name, Number(score[k])]));
    breakdown[suite] = { parts: items, models: Object.fromEntries(names.map(m => [m, { scores }])) };
  }
  const weights = release === '20261014' ? {} : { 'Long Agentic': 2, Coding: 1.5, Design: 1.5 };
  const notes = ['Scores from a single run.', release === '20261014' ? 'Overall is the mean.' : 'Overall is the weighted mean.'];
  if (release === '20261216') notes.push('New in this release (2026-12-16). Design scoring was updated.');
  const costs = names.map(() => ({ ...cost }));
  function csv(data: Record<string, string>[]) {
    const cols = Object.keys(data[0]);
    return [['model', ...cols], ...data.map((r, i) => [names[i], ...cols.map(k => r[k])])].map(r => r.join(',')).join('\n');
  }
  const run = (date = release) => parseV2(date, metadata, csv(names.map(() => score)),
    JSON.stringify({ ...categories, _overall_weights: weights }), csv(costs), JSON.stringify(breakdown), JSON.stringify(notes));
  return { run, metadata, weights, breakdown, notes, costs };
}

test('each LiveBench board keeps its URL, dated feed and scoring rule after a new release', () => {
  assert.equal(november.benchmark, 'livebench-2-0');
  for (const release of Object.keys(boards) as DateKey[]) {
    const board = boards[release];
    const date = release.replace(/(....)(..)(..)/, '$1-$2-$3');
    assert.equal(board.url, 'https://livebench.ai/#/release/' + date);
    assert.equal(board.feed, 'https://livebench.ai/data/' + release + '/table.csv');
    if (release !== '20261106') assert.equal(board.benchmark, 'livebench-2-0-' + date);
    const { rows, headline } = fixture(release).run();
    assert.ok(headline.includes(date));
    assert.equal(rows.length, 56);
    assert.equal(rows[0].score, release === '20261014' ? 14.29 : 22.22);
    assert.equal(rows[0].trials, 1);
    assert.equal(rows[0].cost, 1);
    assert.equal(rows[0].tokens, 10);
    assert.equal(rows[0].date, undefined);
  }
});

test('a changed selector, task layout, weight or protocol cannot silently replace an edition', () => {
  assert.throws(() => releaseInfo(js + releaseList), /Ambiguous/);
  assert.throws(() => releaseInfo(js.replace('20261106', '20261131')), /Invalid release/);
  const data = fixture('20261106');
  data.metadata.dates = ['20261216'];
  assert.throws(() => data.run(), /Missing release/);
  const mixed = fixture('20261025');
  assert.throws(() => mixed.run('20261106'), /Task breakdown/);
  const drift = fixture('20261216');
  drift.breakdown.Coding.parts[0].tasks++;
  assert.throws(() => drift.run(), /Task breakdown/);
  const wrong = fixture('20261106');
  wrong.weights.Design = 1;
  assert.throws(() => wrong.run(), /Changed weight/);
  const stale = fixture('20261216');
  stale.notes.pop();
  assert.throws(() => stale.run(), /Release notes/);
  assert.throws(() => fixture('20261106', 47).run(), /Incomplete release/);
  assert.throws(() => fixture('20261216', 30).run(), /Incomplete release/);
});

test('October 14 keeps distinct billing counts and omits unavailable statistics', () => {
  const { costs, run } = fixture('20261014');
  for (const k of ['data_analysis', 'reasoning']) {
    costs[0][k] = costs[0]['nq_' + k] = costs[0]['out_' + k] = '';
  }
  Object.assign(costs[1], { browser: '0', nq_browser: '0', out_browser: '', nq_long_agentic: '29' });
  const [a, b] = run().rows;
  assert.equal(a.metrics!.tasks, 119);
  assert.equal(a.metrics!.Reasoning, 0);
  assert.ok(!('suiteCost:reasoning' in a.metrics!));
  assert.ok(!('nq_data_analysis' in a.metrics!));
  assert.equal(b.metrics!.tasks, 457);
  assert.equal(b.metrics!.nq_browser, 0);
  assert.ok(!('out_browser' in b.metrics!));
  assert.equal(b.cost, 446 / 457);
  assert.equal(b.tokens, 10);
  costs[0].reasoning = '1';
  assert.throws(run, /Invalid nq_reasoning/);
  const later = fixture('20261025');
  later.costs[1].nq_long_agentic = '29';
  assert.throws(later.run, /Cost denominator/);
});
