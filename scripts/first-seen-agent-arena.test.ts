import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

type Row = Parameters<typeof snapshot>[0]['rows'][number];
const feed = 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset (subset ';
const url = 'https://arena.ai/leaderboard/agent';
const posted = '2026-12-15', first = '2026-12-04';
const flash = 'deepseek-v4-1-flash', pro = 'deepseek-v4-pro';
const october = flash + '-1017', august = pro + '-0813', december = flash + '-1214';
const models = [
  { id: flash, released: '2026-09-09' }, { id: pro, released: '2026-04-24' },
  { id: october, released: '2026-10-17' }, { id: august, released: '2026-08-13' },
  { id: december, released: '2026-12-14' },
];
const originals: Row[] = [
  ['agent-arena', 'deepseek-v4-pro', 'high', null, -2.7969, '2026-04-24', null, null, {
    ciLow: -5.0139, ciHigh: -0.58, sessions: 5492,
    observations: 112720, bash_reliability: -0.269, bash_reliability_ciLow: -1.5869,
    bash_reliability_ciHigh: 1.0488, bash_reliability_sessions: 1532, bash_reliability_observations: 80933,
    praise_complaint: -1.8994, praise_complaint_ciLow: -7.139, praise_complaint_ciHigh: 3.3402,
    praise_complaint_sessions: 1347, praise_complaint_observations: 1494, steerability: -6.1174,
    steerability_ciLow: -8.5884, steerability_ciHigh: -3.6464, steerability_sessions: 4490,
    steerability_observations: 27049, task_outcome_explicit: -1.6379, task_outcome_explicit_ciLow: -5.5342,
    task_outcome_explicit_ciHigh: 2.2584, task_outcome_explicit_sessions: 2635, task_outcome_explicit_observations: 3247,
  }, {'run': '2026-08-13', 'low': -5.0139, 'high': -0.58, 'license': 'MIT'}],
  ['agent-arena', 'deepseek-v4-1-flash', 'max', null, -0.4382, '2026-09-09', null, null, {
    ciLow: -0.9412, ciHigh: 0.0649, sessions: 168340,
    observations: 7713400, costPerTaskMedianUsd: 0.16607, outputTokensPerTaskMedian: 94824,
    bash_reliability: -0.4792, bash_reliability_ciLow: -0.7059, bash_reliability_ciHigh: -0.2525,
    bash_reliability_sessions: 53267, bash_reliability_observations: 6532600, praise_complaint: -2.4892,
    praise_complaint_ciLow: -3.6777, praise_complaint_ciHigh: -1.3007, praise_complaint_sessions: 39464,
    praise_complaint_observations: 46824, steerability: -0.176, steerability_ciLow: -0.6834,
    steerability_ciHigh: 0.3313, steerability_sessions: 123520, steerability_observations: 1045600,
    task_outcome_explicit: 1.3711, task_outcome_explicit_ciLow: 0.4625, task_outcome_explicit_ciHigh: 2.2797,
    task_outcome_explicit_sessions: 67891, task_outcome_explicit_observations: 88449,
  }, {'run': '2026-12-15', 'low': -0.9412, 'high': 0.0649, 'license': 'MIT'}],
  ['agent-arena-index', 'deepseek-v4-pro', 'high', null, 1071.8, '2026-04-24', null, null, {
    ciLow: 1049.6, ciHigh: 1094, sessions: 5456,
    chat: 1032.2, code: 1087.6, work: 1081.2,
    taskOutcome: 1082, taskOutcomeChat: 1024, taskOutcomeCode: 1101.9,
    taskOutcomeWork: 1097.5, toolEfficiency: 1101.8, toolEfficiencyChat: 1037.7,
    toolEfficiencyCode: 1132.6, toolEfficiencyWork: 1112.4, toolEfficiencyRate: 95.36,
  }, {'run': '2026-08-13', 'low': 1049.6, 'high': 1094, 'license': 'MIT'}],
  ['agent-arena-index', 'deepseek-v4-1-flash', 'max', null, 1095.39, '2026-09-09', null, null, {
    ciLow: 1090.2, ciHigh: 1100.6, sessions: 146720,
    chat: 1067.7, code: 1119.3, work: 1101.9,
    taskOutcome: 1094.1, taskOutcomeChat: 1068.9, taskOutcomeCode: 1115.4,
    taskOutcomeWork: 1100.8, toolEfficiency: 1099.7, toolEfficiencyChat: 1075.6,
    toolEfficiencyCode: 1101.3, toolEfficiencyWork: 1097, toolEfficiencyRate: 95.32,
    costPerTaskMedianUsd: 0.16607, outputTokensPerTaskMedian: 94824,
  }, {'run': '2026-12-15', 'low': 1090.2, 'high': 1100.6, 'license': 'MIT'}],
];

for (const a of originals) {
  const [id, old, setting] = a, max = old === flash;
  const page = { url, feed: feed + (id === 'agent-arena'
    ? 'agent, split latest, category overall)' : 'agent_capability, split latest, every category)') };
  const view = (rows: Row[], source = page, catalog = models) =>
    snapshot({ boards: { [id]: source }, rows }, catalog);
  const b = structuredClone(a);
  b[1] = max ? october : august;
  b[5] = max ? '2026-10-17' : '2026-08-13';
  (b[9] as { run: string }).run = posted;
  const start = view([a]), finish = view([b]);
  const key = rowKey(id, b[1], setting, null);

  test(`${id} ${setting} keeps the December 15 observation and the original first day`, () => {
    const ledger: Ledger = { about: '', since: '2026-11-01', updated: first, boards: {}, columns: [],
      rows: max ? [] : [[id, old, setting, null, first]] };
    const move = () => updateLedger(ledger, start, finish, '2026-12-23');
    assert.deepEqual(move(), { rows: [], boards: [], mass: [] });
    assert.deepEqual(move().rows, []);
    assert.deepEqual(ledger.rows, max ? [] : [[id, old, setting, null, first], [id, august, setting, null, first]]);
    const later: Row = [id, december, 'max', null, 0, '2026-12-14'];
    assert.deepEqual(newPosts(start, view([b, later]), new Set()).rows, [rowKey(id, december, 'max', null)]);
  });

  test(`${id} ${setting} rejects ambiguity and changes in dates, feed, effort or measurements`, () => {
    const count = (next = finish, prior = start) => newPosts(prior, next, new Set()).rows;
    assert.deepEqual(count(view([b, b])), [key]);
    assert.deepEqual(count(view([a, b])), [key]);
    assert.deepEqual(count(finish, view([a, a])), [key]);
    assert.deepEqual(count(finish, view([])), [key]);
    for (const source of [{ ...page, url: page.url + '/' }, { ...page, feed: page.feed + ' ' }]) {
      assert.deepEqual(count(view([b], source)), [key]);
      assert.deepEqual(count(view([b], source), view([a], source)), [key]);
    }
    const stale = models.map(m => m.id === b[1] ? { ...m, released: posted } : m);
    assert.deepEqual(count(view([b], page, stale)), [key]);
    for (const [column, replacement] of [[2, 'low'], [3, 'Other'], [4, 0], [5, posted], [6, 0], [7, 0],
      [8, { ...b[8] as object, sessions: 999 }], [9, { ...b[9] as object, run: '2026-12-17' }],
      [9, { ...b[9] as object, license: 'Other' }]] as const) {
      const changed = structuredClone(b);
      changed[column as number] = replacement;
      assert.deepEqual(count(view([changed])), [rowKey(id, b[1], changed[2], changed[3])]);
      const previous = structuredClone(a);
      previous[column as number] = replacement;
      assert.deepEqual(count(finish, view([previous])), [key]);
      assert.equal(count(view([changed]), view([previous])).length, 1);
    }
  });
}
