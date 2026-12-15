import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addGym, gymRows, type GymRun } from './browsergym.ts';
import { month, percent, sheetRows } from './webarena-sheet.ts';

const run: GymRun = {
  agent_name: 'GenericAgent-GPT-o1-mini', benchmark: 'WorkArena-L1', study_id: '2024-10-23_14-17-40',
  date_time: '2024-10-23 22:30:06', score: 56.7, std_err: 2.7, comments: 'NA',
  followed_evaluation_protocol: 'Yes', reproducible: 'Yes', benchmark_tuned: 'No',
  benchmark_specific: 'No', original_or_reproduced: 'Original',
};
const rows = (...runs: GymRun[]) => gymRows('WorkArena-L1', run.agent_name, runs);

test('BrowserGym keeps distinct trials and protocol changes on the same agent', () => {
  const reproduced = { ...run, original_or_reproduced: 'Reproduced', score: 51.8, std_err: 2.8,
    study_id: 'f3e1fcb8-5fc5-4115-9e00-27251508e2c7', date_time: '2025-02-07 14:00:00' };
  const pair = rows(run, reproduced);
  assert.deepEqual(pair.map(r => [r.score, r.date, r.metrics?.stderr]), [[56.7, '2024-10-23', 2.7], [51.8, '2025-02-07', 2.8]]);
  assert.ok(pair.every(r => r.model === 'o1-mini' && r.harness === 'AgentLab GenericAgent' && r.verified));
  assert.match(pair[0].setting!, /^Original/);
  assert.match(pair[1].setting!, /^Reproduced/);
  const variant = rows({ ...run, followed_evaluation_protocol: 'No', comments: 'Increased max_steps from 15 to 30' })[0];
  assert.equal(variant.verified, false);
  assert.match(variant.setting!, /15 to 30/);
});

test('Only a documented study pins a checkpoint. The placeholder date uses the study day.', () => {
  const agent = 'GenericAgent-GPT-4o';
  const pin = { ...run, agent_name: agent, score: 45.5, date_time: '2021-01-01 12:00:00' };
  const [original] = gymRows('WorkArena-L1', agent, [pin]);
  assert.equal(original.model, 'gpt-4o-2024-08-06');
  assert.equal(original.date, '2024-10-23');
  const [other] = gymRows('WorkArena-L1', agent, [{ ...pin, study_id: '2025-01-01_12-00-00' }]);
  assert.match(other.model, /unspecified/);
  assert.match(gymRows('WorkArena-L1', 'GenericAgent-o3-mini', [{ ...run,
    agent_name: 'GenericAgent-o3-mini', study_id: 'f3e1fcb8-5fc5-4115-9e00-27251508e2c7' }])[0].model, /README names o1-mini/);
});

test('Reject a different test, ambiguous identity, subset, duplicate, invalid percentage or missing uncertainty', () => {
  for (const change of [
    { agent_name: 'AnotherAgent' }, { benchmark: 'WorkArena-L3' }, { study_id: '-' },
    { score: -1 }, { score: 101 }, { score: NaN }, { std_err: -1 }, { std_err: Infinity },
    { comments: 'Intersection of finished tasks across agents.' }, { comments: '9 tasks' },
    { date_time: '2024-02-31 12:00:00' }, { original_or_reproduced: 'Other' }, { followed_evaluation_protocol: '' },
  ]) assert.throws(() => rows({ ...run, ...change }));
  assert.throws(() => rows(run, run));
  assert.throws(() => rows());
  assert.throws(() => gymRows('WorkArena-L1', 'Unknown', [{ ...run, agent_name: 'Unknown' }]));
});

test('Only a documented cross-listing merges. A reproduction with the same score remains separate.', () => {
  const official = { model: 'A3-Qwen3.5-9B', score: 42.1, harness: 'AgentLab GenericAgent', link: 'https://example.org/study', metrics: { openSystem: 1 } };
  const gym = { ...official, link: 'https://example.org/result', setting: 'Original', metrics: { stderr: 1.2 } };
  const got = addGym([official], [gym, { ...gym, setting: 'Reproduced' }], [official.model]);
  assert.equal(got.length, 2);
  assert.equal(got[0].link, official.link);
  assert.deepEqual(got[0].metrics, { openSystem: 1, stderr: 1.2 });
  assert.equal(got[1].source, 'browsergym');
  assert.throws(() => addGym([official], [{ ...gym, score: 18 }], [official.model]));
  assert.throws(() => addGym([official], [], [official.model]));
  assert.throws(() => addGym([official], [gym, gym], [official.model]));
});

test('The WebArena subset section cannot be mistaken for the whole test', () => {
  const columns = ['Model', 'Success Rate (%)', 'Result Source'];
  const html = '<table>' + [columns, ['A', '0', 'Work'], ['WebArena Subset'], ['AutoManual', '65.1', 'Work']]
    .map(r => '<tr><td>1</td>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>';
  assert.equal(sheetRows(html, columns).length, 1);
  assert.throws(() => sheetRows(html.replace('Result Source', 'Model'), columns));
  assert.equal(month('02/2026'), '2026-02');
  assert.throws(() => month('13/2026'));
  assert.equal(percent('0%'), 0);
  for (const value of ['', 'nan', '32 of 200', '102', '-5', '31.2 ± 1.0']) assert.throws(() => percent(value));
});
