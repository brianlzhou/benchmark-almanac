import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildHarnessIndex, classifyEntryKind, isIsolatedEntryKind } from '../../../src/lib/entry-kind.ts';
import { buildProductIndex } from '../../../src/lib/product-analytics.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';
import season from '../../leaderboards/robocoliseum-ii.ts';
import { refreshBoardTables } from '../board-tables.ts';
import { makeResolver } from '../models.ts';
import { dataPath, readJson } from '../util.ts';

const id = 'robocoliseum-ii';
const resolve = makeResolver(season.aliases);
const retrieval = '2026-12-22';
// Overall scores from the public Season II response. Track fixtures deliberately arrive in a different order.
const agents: [string, number][] = [
  ['HexaShell', .540825], ['Auriga', .4231433333333333], ['GPT-6.3 Astra', .39305], ['FF Omnimind', .27464791666666666],
  ['GPT-6.2 Astra', .27374343673], ['Gemini 4 Neon', .2443], ['Claude Fable 5.2', .18295], ['JoyIndustrial-RUA', .1422],
  ['GPT-6 Astra', .137325], ['PoliSys', .1288975], ['Claude Opus 5.5', .117675], ['NexusBrain', .1127125],
  ['Gemini 4 Argon', .1074], ['GPT-6.1 Sol', .10325], ['GPT-6.1 Terra', .062925], ['DeepSeek-V4.1-Flash', .0277], ['Muse Wonder 1.0', .01905],
];
const policies: [string, number][] = [
  ['GreenVLA 2.0', .232925], ['Xiaomi-Robotics-1', .19694875], ['Xiaomi-Robotics-0', .146351], ['π₀.₅', .11215],
  ['Wall-OSS-1.0-Lite', .09197625], ['GCWM-TCAM', .067845], ['LingBot-VLA-2.0', .065225], ['GR00T N1.7', .05925],
  ['OpenWAM-Alpha', .055722], ['DECO', .050794791666666665], ['Dream-1 SFT 10k steps', .049736125], ['InternVLA-A1.5', .045825],
  ['StarVLA', .040625], ['Dream-1 zero-shot', .009014], ['Meituan-Robotics-0', .00452775],
];

function fixture() {
  const items = [agents, policies].flatMap((group, i) => group.map(([model_name, score]) => ({
    model_name, score, model_type: i ? 'policy' : 'agent', rank: 0,
    submit_time: model_name === 'HexaShell' ? '2026-12-15 11:04:58' : '2026-12-22 11:04:07',
    organization: model_name === 'HexaShell' ? '六角未来' : 'Baseline',
    paper_link: model_name === 'HexaShell' ? 'https://github.com/HexaFuture/HexaShell' : '',
    boards: [
      { board: 'dexmanip', score: .4584 }, { board: 'wbc', score: .47 },
      { board: 'finemanip', score: model_name === 'NexusBrain' ? .16325 : .6811 }, { board: 'crsemb', score: .5538 },
    ],
  }))).sort((a, b) => b.score - a.score);
  items.forEach((r, i) => { r.rank = i + 1; });
  items.unshift({ ...items[1], rank: 0, score: .584, model_name: 'GPT-Ada', boards: [] });
  return items;
}

async function snapshot(edit?: (items: ReturnType<typeof fixture>) => void) {
  const items = fixture();
  edit?.(items);
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async url => {
    assert.equal(++calls, 1);
    assert.equal(String(url), 'https://robocoliseum.ai/api/challenge/leaderboard/v2?page=1&per-page=100&model_type=all&sort=score&order=desc');
    return Response.json({ items, total: items.length, per_page: 100, page: 1, total_pages: 1 });
  };
  try { return await season.fetchWithTables(name => resolve(name)?.id, retrieval); }
  finally { globalThis.fetch = original; }
}

test('One Season II read preserves rank, track order, dates and the two official scopes', async () => {
  const { rows, tables } = await snapshot();
  const [agent, policy] = tables[id];
  assert.deepEqual(tables[id].map(t => t.key), ['season-ii-agent', 'season-ii-policy']);
  assert.deepEqual(agent.rows.map(r => r.label), agents.map(([name]) => name));
  assert.deepEqual(policy.rows.map(r => r.label), policies.map(([name]) => name));
  assert.equal(rows.length, 32);
  assert.equal(rows[2].date, retrieval);
  assert.equal(rows[2].score, 39.31);
  assert.equal(agent.rows[2].model, 'gpt-6-3-astra');
  assert.equal(agent.rows[15].model, 'deepseek-v4-1-flash');
  assert.equal(rows[28].model, 'DeepSeek-V4.1-Flash');
  assert.equal(policy.rows[13].model, undefined);
  assert.equal(rows[30].setting, 'Policy, zero-shot');
  assert.equal(agent.rows[11].values[1], 16.33);
  assert.equal(tables[id].every(t => t.retrieved === retrieval), true);
  assert.ok(!rows.some(r => r.model === 'GPT-Ada' || r.score === 58.4));
  assert.match(agent.note!, /GPT-Ada at 58.4 points without a rank/);
  const later = await snapshot(a => { a.shift(); });
  assert.doesNotMatch(later.tables[id][0].note!, /GPT-Ada|58\.4/);
});

test('HexaShell stays separate from the standalone GPT-6.2 Astra baseline', async () => {
  const { rows, tables } = await snapshot();
  const [system, baseline] = rows.filter(r => r.model === 'GPT-6.2 Astra');
  assert.equal(system.score, 54.08);
  assert.equal(system.harness, 'HexaShell');
  assert.equal(system.submitter, '六角未来');
  assert.equal(system.date, '2026-12-15');
  assert.match(system.setting!, /practice/);
  assert.equal(baseline.score, 27.37);
  assert.equal(baseline.harness, undefined);
  assert.equal(baseline.submitter, undefined);
  assert.deepEqual(tables[id][0].rows[0], {
    label: 'HexaShell', model: 'gpt-6-2-astra', harnessId: 'hexashell',
    setting: 'GPT-6.2 Astra with task guidance from practice runs', values: [54.08, 68.11, 55.38, 47, 45.84],
  });
  const model = resolve(system.model, system.date)!.id;
  assert.equal(model, 'gpt-6-2-astra');
  const ctx = {
    benchById: new Map([[id, { id }]]), modelById: new Map([[model, { id: model, name: system.model, lab: 'openai' }]]),
    boards: { [id]: season }, productIndex: buildProductIndex([]), labByKey: new Map<string, string>(),
    harnessByKey: buildHarnessIndex(readJson(dataPath('harnesses.json'))),
  };
  assert.ok(isIsolatedEntryKind(classifyEntryKind(ctx, id, model, system.harness)));
  assert.equal(classifyEntryKind(ctx, id, model, baseline.harness), 'model');
});

test('Refreshing both Season II tables retains prior identities and leaves the Voyager chart alone', async () => {
  const { tables } = await snapshot();
  const saved = readJson<MeasureTables>(dataPath('measure-tables.json'))[id];
  // Select the 29 original identities even after the live tables gain more entries.
  const prior = new Set([...agents, ...policies].map(([label]) => label));
  for (const label of ['GPT-6.3 Astra', 'GreenVLA 2.0', 'DECO']) prior.delete(label);
  const original = saved.map(t => t.key === 'voyager-simulations' ? t : {
    ...t, retrieved: '2026-12-21', rows: t.rows.filter(r => prior.has(r.label)),
  });
  assert.deepEqual(original.map(t => t.rows.length), [16, 13, 5]);
  const input = JSON.stringify({ [id]: original }, null, 2);
  const models = new Set(readJson<{ id: string }[]>(dataPath('models.json')).map(m => m.id));
  const refresh = () => refreshBoardTables(input, tables, new Set([id]), models);
  const result = JSON.parse(refresh())[id];
  assert.deepEqual(result, [...tables[id], original[2]]);
  assert.equal(result[2].rows[0].values[0], 58.4);
  tables[id][0].rows[0].harnessId = undefined;
  assert.throws(refresh, /changed scope/);
});

test('Season II rejects changed attribution, lost group coverage and rank drift', async () => {
  await assert.rejects(snapshot(a => { a[1].submit_time = '2026-12-22 11:04:07'; }), /HexaShell/);
  await assert.rejects(snapshot(a => { a[1].paper_link = ''; }), /HexaShell/);
  await assert.rejects(snapshot(a => { a[7].model_type = 'agent'; }), /Incomplete.*policy/);
  await assert.rejects(snapshot(a => { a[5].model_name = 'Another entry'; }), /baseline/);
  await assert.rejects(snapshot(a => { a[6].score = .55; }), /rank/);
});
