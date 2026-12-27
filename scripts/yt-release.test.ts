import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { release, type Track } from './lib/boards/yt-release.ts';
import { readTrack, readViews } from './lib/boards/yt-scores.ts';

// Synthetic results. Keep the sizes and names from the December preview,
// but give all entrants the same scores to make mislabelled data detectable
// even when the summary statistics still agree.
const cohortId = '2026-12-v2', dataStatus = 'baseline_preview', date = '2026-12-27';
const systems = [
  ['Hitfactor', 'hitfactor', 'hitfactor'],
  ['Claude Opus 5.6', 'anthropic', 'claude-opus-5-6'],
  ['Claude Fable 5.2', 'anthropic', 'claude-fable-5-2'],
  ['GPT-6.3 Astra', 'openai', 'gpt-6-3-astra'],
  ['Gemini 4 Neon', 'google', 'gemini-4-neon'],
];
const resolve = (name: string) => systems.slice(1).find(s => s[0] === name)?.[2];
const labels = systems.slice(0, 4).map(([name, modelFamily], i) => ({
  entrantId: i ? modelFamily + '/' + name.toLowerCase().replaceAll(' ', '-') + '-context' : 'hitfactor',
  displayName: i ? name + ' (Context)' : name, modelFamily,
  entrantTier: i ? 'context_llm' : 'specialized_system',
  costUsd: i ? 0.0000127 : null, latencyMs: 300,
}));
const roster = Array.from({ length: 40 }, (_, i) => ['UC' + i, 'Channel ' + i, '@test' + i, i < 13 ? 7 : 6]);
const rosterHash = createHash('sha256').update(JSON.stringify(roster.map(([id, , handle, n]) => [id, handle, n]))).digest('hex');
const views = labels.map(r => ({
  ...r, significantChannels: 0, tauBAccuracy: 0.6605, tauBCi95: [0.4, 0.8], tiesHalfAccuracy: 0.5,
  topQuintile3xRate: 0.4, topQuintile5xRate: 0.1, topQuintileFlopRate: 0.05,
  audit: roster.map(() => [0.6605, 0.5, -0.1, 0.8, false, r.costUsd, 300]),
}));
const packaging = labels.map(r => ({
  ...r, dataStatus, totalPairs: 263, weightedAccuracy: 0.5, weightedCi95: [0.44000826223424766, 0.5599917377657524],
  bySource: {
    public_parallel: { source: 'public_parallel', status: 'scored', pairs: 48, accuracy: 0.5, ci95: [0.36389330502679396, 0.636106694973206] },
    studio: { source: 'studio', status: 'scored', pairs: 215, accuracy: 0.5, ci95: [0.43375497096624394, 0.5662450290337561] },
  },
  byModality: { title: { pairs: 48, accuracy: 0.5 }, thumbnail: { pairs: 67, accuracy: 0.5 }, both: { pairs: 148, accuracy: 0.5 } },
  clearGapPairs: 134, strongGapPairs: 82, clearGapAccuracy: 0.649254, strongGapAccuracy: 0.5,
  singlePassAccuracy: 0.49, flipRate: 0.25, positionBiasPp: -2.5, commitSha: null,
}));
function hookGroup(one: boolean) {
  const shared = { subTrack: one ? '3b' : '3a', dataStatus, evaluatedChannels: one ? 1 : 5,
    majorChannels: one ? 1 : 5, evaluatedVideos: one ? 150 : 267 };
  const ci = one ? null : [0.3, 0.7];
  const entrants = systems.map(([displayName, modelFamily, id], i) => ({
    ...shared, displayName, modelFamily, kHistory: one ? (i ? 10 : 100) : null,
    entrantId: i ? id + (one ? '-ctx' : '-mm') : one ? 'hitfactor-adapted-k100' : 'hitfactor-zeroshot-curve891',
    entrantTier: i ? (one ? 'context_llm' : 'multimodal_llm') : one ? 'specialized_adapted' : 'specialized_system',
    studyAccuracy: one ? 0.5 : 0.625, studyMajorMacroAccuracy: one ? 0.5 : 0.625, studyMicroAccuracy: 0.5,
    studyPairs: one ? 2331 : 2943, studyCi95: ci, studyMajorCi95: ci,
    broadAccuracy: 0.5, broadMajorMacroAccuracy: 0.5, broadMicroAccuracy: 0.5,
    broadPairs: one ? 7433 : 8968, broadCi95: ci, broadMajorCi95: ci,
    costUsdPerClip: i ? 0.00123 : 0, latencyMs: 15, paretoOptimal: !i, q4MinusQ1AwrPp: -1, spearmanRho: 0.7,
  }));
  return { ...shared, cohortId: one ? 'track3b_1ch_150' : 'track3a_5ch_267', entrants };
}

function fixture() {
  const group = (horizon: number, tier: string) => {
    const active = horizon === 30 && tier !== 'T3_HOOK';
    const sample = { horizon, tier, dataStatus, cohortId, evaluatedChannels: active ? 40 : 0, evaluatedVideos: active ? 253 : 0 };
    const records = active ? 'project("' + tier + '",' + JSON.stringify(views) + ')' : '[]';
    return tier + ':{' + JSON.stringify(sample).slice(1, -1) + ',entrants:' + records + '}';
  };
  const byDay = [7, 30].map(d => d + ':{' + ['T1_TITLE', 'T2_PACKAGE', 'T3_HOOK'].map(t => group(d, t)).join(',') + '}');
  const names = Object.keys(views[0]).filter(k => k !== 'audit').map(k => k + ':row.' + k).join(',');
  return [
    'const channels=' + JSON.stringify(roster) + ';',
    'function project(tierName, records) { return records.map(row=>({',
    'horizon:30,tier:tierName,dataStatus:"baseline_preview",status:"scored",channelsEvaluated:40,videosEvaluated:253,',
    names + ',channelAudit:channels.map(([id,name,user,size],pos)=>{',
    'const sample=row.audit[pos];return {channelId:id,channelName:name,handle:user,n:size,',
    'tauBAccuracy:sample[0],tiesHalfAccuracy:sample[1],spearmanRho:sample[2],permP:sample[3],',
    'significant:sample[4],costUsd:sample[5],latencyMs:sample[6],status:"verified_baseline"};})}));}',
    'const current={schemaVersion:"1.0",activeCohortId:"2026-12-v2",dataStatus:"baseline_preview",',
    'baselineReferenceDate:"2026-12-25",updatedAt:"2026-12-26T17:27:18.793Z",track1:{' + byDay.join(',') + '},',
    'track2:' + JSON.stringify({ cohortId, dataStatus, entrants: packaging }) + ',',
    'track3:' + JSON.stringify({ cohortId, dataStatus, zeroShot: hookGroup(false), channelAdapted: hookGroup(true) }) + '};',
  ].join('\n');
}
const asset = fixture();

function page(track: Track) {
  const [attrs, selected, size, score] = {
    views: ['data-testid="track1-section" data-horizon="30" data-tier="T2_PACKAGE"', 'Title + thumbnail',
      '253 videos · 40 channels', '66.0% 95% confidence interval [40.0%, 80.0%]'],
    packaging: ['data-testid="track2-section"', 'All tests', '263 pairs', '50.0% 95% confidence interval [44.0%, 56.0%]'],
    hooks: ['data-testid="track3-section" data-subtrack="3a"', 'Across channels',
      '267 videos · 5 channels', '62.5% 95% confidence interval [30.0%, 70.0%]'],
  }[track];
  const rows = track === 'hooks' ? hookGroup(false).entrants : labels;
  const bars = rows.map(({ entrantId }, i) => '<button data-testid="pareto-point-' + entrantId + '">' +
    systems[i][0] + (i ? ' Frontier LLM ' : ' Specialized ') + score + '</button>');
  return '<section ' + attrs + '><button aria-pressed="true">' + selected + '</button>' + size + ' · ' + cohortId +
    bars.join('') + '</section>';
}

function readView(input: string) {
  const { data, channels } = release(input);
  return readViews(page('views'), data, channels, resolve, date, rosterHash);
}
function read(track: Track, input = asset, html = page(track)) {
  return readTrack(track, html, input, resolve, date);
}
function change(from: string, to: string) {
  const input = asset.replace(from, to);
  assert.notEqual(input, asset, from);
  return input;
}

test('Day 30 preserves the source precision, unmatched system and 320 channel measurements', () => {
  const { entries, tables } = readView(asset);
  assert.equal(entries.length, 4);
  assert.equal(entries[0].row.score, 66.05);
  assert.equal(entries[0].row.cost, undefined);
  assert.equal(entries[1].row.cost, 0.0000127);
  assert.deepEqual(tables.map(t => t.rows.length), [4, 160, 160]);
  assert.equal(tables[0].rows.find(r => r.label === 'Hitfactor')?.model, undefined);
  assert.equal(tables[1].rows[0].model, 'claude-fable-5-2');
  assert.deepEqual(tables[2].rows[0].values, [7, 66.05, 50, -0.1, 0.8, 0, 0.0000127, 300]);
  assert.throws(() => read('views'), /ordered channel roster/);
});

test('Packaging uses both orders, keeps positions signed and distinguishes the three filters', () => {
  const { rows, tables } = read('packaging');
  assert.equal(rows.length, 4);
  assert.deepEqual(rows[0].metrics, { singlePass: 49, flips: 25, bias: -2.5, latency: 300, clear: 64.9254, strong: 50 });
  const values = tables['yt-bench-packaging'][0].rows[0].values;
  assert.equal(values.length, 12);
  assert.ok(Math.abs(values[4]! - 38.35674665403804) < 1e-11);
  assert.ok(Math.abs(values[7]! - 42.04714779657883) < 1e-11);
});

test('Hooks separates channel and pair weights, explicit zero costs and the two history budgets', () => {
  const { rows, tables } = read('hooks');
  assert.equal(rows.length, 5);
  assert.equal(rows[0].score, 62.5);
  assert.equal(rows[0].metrics?.pairWeighted, 50);
  assert.equal(rows[0].metrics?.clipCost, 0);
  assert.equal(rows[1].cost, 0.00123);
  const [broad, one] = tables['yt-bench-hooks'];
  assert.deepEqual(broad.rows[0].values, [50, 30, 70, 50]);
  assert.deepEqual(one.rows.map(r => r.values[0]), [100, 10, 10, 10, 10]);
  assert.equal(one.rows[0].values[5], 0);
});

test('Rejects stale, truncated, duplicated and nonliteral releases without executing the script', () => {
  for (const input of [
    change('2026-12-v2', '2026-W47'), change('17:27:18.793Z', '17:30:00.000+01:00'),
    change('schemaVersion:"1.0"', 'schemaVersion:"1.0",schemaVersion:"1.0"'),
    change('project("T1_TITLE"', 'unknown("T1_TITLE"'),
    change('track1:{', 'track1:(()=>{throw Error("should never run")})(),ignored:{'),
    asset + 'const broken = [', asset + 'current.track2.entrants[0].clearGapAccuracy=0.1;',
    change('const current', 'channels.reverse();const current'),
  ]) assert.throws(() => release(input), /Review yt-bench/);
});

test('Rejects wrong wrappers, indices, cohort sizes, order, weights and identities', () => {
  const exchanged = roster.slice();
  [exchanged[0], exchanged[1]] = [exchanged[1], exchanged[0]];
  for (const [from, to] of [
    ['records.map', 'other.map'], ['row.tauBAccuracy', 'other.tauBAccuracy'], ['row.audit[pos]', 'other.audit[pos]'],
    ['row.audit[pos]', 'row.audit[0]'], ['costUsd:sample[5]', 'costUsd:sample[6]'],
    [JSON.stringify(roster), JSON.stringify(exchanged)], ['"@test0"', '"@testOther"'],
    ['"evaluatedVideos":253', '"evaluatedVideos":252'], ['"significantChannels":0', '"significantChannels":1'],
    ['"costUsd":0.0000127', '"costUsd":0.5'], ['"tier":"T1_TITLE"', '"tier":"T3_HOOK"'],
    ['"entrantId":"hitfactor"', '"entrantId":"anthropic/claude-opus-5.6-context"'],
    ['"modelFamily":"hitfactor"', '"modelFamily":"google"'], ['"tauBAccuracy":0.6605', '"tauBAccuracy":0.7'],
  ]) assert.throws(() => readView(change(from, to)), /Review yt-bench/, from);
  assert.throws(() => readView(change(JSON.stringify(views), JSON.stringify(views.slice(1)))), /entrants/);
});

test('Rejects changed paired tests and invented or inconsistent confidence intervals', () => {
  for (const [from, to] of [
    ['"clearGapPairs":134', '"clearGapPairs":135'], ['"clearGapAccuracy":0.649254', '"clearGapAccuracy":0.643219'],
    ['"pairs":67', '"pairs":66'], ['0.44000826223424766', '0.44002'], ['0.36389330502679396', '0.37'],
    ['"both":{"pairs":148,"accuracy":0.5', '"both":{"pairs":148,"accuracy":0.75'],
    ['"commitSha":null', '"commitSha":"different"'],
  ]) assert.throws(() => read('packaging', change(from, to)), /Review yt-bench/, from);
  for (const [from, to] of [
    ['"kHistory":100', '"kHistory":10'], ['"studyPairs":2943', '"studyPairs":2944'],
    ['"studyCi95":null', '"studyCi95":[0.1,0.9]'], ['"studyMajorMacroAccuracy":0.625', '"studyMajorMacroAccuracy":0.5'],
    ['"costUsdPerClip":0,', '"costUsdPerClip":null,'], ['"channelAdapted":', '"newGroup":{},"channelAdapted":'],
  ]) assert.throws(() => read('hooks', change(from, to)), /Review yt-bench/, from);
});

test('Requires the selected setting, bar identity, value and confidence endpoints', () => {
  const html = page('packaging');
  for (const key of ['All tests', '263 pairs', 'pareto-point-hitfactor', '50.0%', '56.0%', 'aria-pressed="true"']) {
    assert.throws(() => read('packaging', asset, html.replace(key, 'other')), /Review yt-bench/, key);
  }
});
