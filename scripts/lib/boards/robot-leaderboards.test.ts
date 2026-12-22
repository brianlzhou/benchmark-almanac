import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import six from '../../leaderboards/six-easy-tasks.ts';
import paper, { parseEBenchHeadline } from '../../leaderboards/ebench.ts';
import eb from '../../leaderboards/ebench-test-mini.ts';
import season from '../../leaderboards/robocoliseum-ii.ts';

// Exercise the same public readers as sync without reaching the network.
async function replay<T>(load: (url: string, init?: RequestInit) => string, f: () => Promise<T>) {
  const old = globalThis.fetch;
  globalThis.fetch = async (url, init) => new Response(load(String(url), init));
  try { return await f(); } finally { globalThis.fetch = old; }
}
const systems = [
  ['codex-gpt-6.2-astra', 'Codex (GPT-6.2 Astra)', 6, 'ultrafast'],
  ['claude-code-fable-5-2', 'Claude Code (Fable 5.2)', 6, 'fast'],
  ['codex-gpt-6.3-astra', 'Codex (GPT-6.3 Astra)', 20, 'fast'],
  ['antigravity-gemini-helium-robotics', 'Antigravity (Gemini Helium, Robotics plugin)', 20, 'standard'],
  ['claude-code-opus-5-6', 'Claude Code (Opus 5.6)', 20, 'standard'],
] as const;
function index() {
  const models: Record<string, string> = Object.fromEntries(systems.map(([id, label]) => [id, label]));
  const runs = systems.flatMap(([model, , n, mode]) =>
    ['Bottle', 'Envelope', 'Padlock', 'Backpack', 'Container', 'Ziplock'].flatMap(task =>
      Array.from({ length: n }, (_, i) => {
        const trial = i + 1;
        const codex = model.startsWith('codex');
        const gemini = model.startsWith('antigravity');
        const opus = model.endsWith('opus-5-6');
        const missing = opus && ((task === 'Bottle' && trial === 5) || (task === 'Padlock' && trial === 6));
        const success = opus && task === 'Ziplock' && trial === 1;
        return {
          benchmark: 'six-easy-tasks-v1', leaderboard: ['six-easy-tasks'], task, trial, mode, model,
          control: 'direct', replacement: false, rerun: null, effort: 'high', termination: 'time_limit',
          outcome: success ? 'complete' : 'zero', score: success ? 1 : 0, cost_is_estimate: codex || gemini,
          minutes: 6, calls: 12, date: '2026-12-21T10:00:00Z', policy_time_limit_s: 360,
          grading: gemini ? 'Agent review' : 'Human-labeled', cost: missing ? null : 1.2,
          usage: missing ? null : { input: 100, output: 30, cached_input: 40, cache_write: gemini ? null : 5, thinking: null },
          tokens: missing ? null : codex ? 130 : gemini ? 170 : 175,
        };
      })));
  return { models, runs };
}
function setRead(mutate?: (data: ReturnType<typeof index>) => void) {
  const data = index();
  mutate?.(data);
  const raw = JSON.stringify(data);
  const hash = createHash('sha256').update(raw).digest('hex').slice(0,12);
  return replay(url => {
    if (url === six.feed) return 'Six Easy Tasks Est. cost<script src="/assets/runs.abc.js"></script>';
    if (url.endsWith('.js')) return '["model","Model"] ["leaderboard","Leaderboard"] t.getAll(n).filter(Boolean) Est. cost Vt(e.cost, "/all-runs/runs.' + hash + '.json"';
    assert.ok(url.endsWith('/runs.' + hash + '.json'));
    return raw;
  }, () => six.fetch());
}
test('Six Easy Tasks scores all 120 Opus attempts without imputing usage', async () => {
  const a = await setRead();
  assert.equal(a.length, 5);
  assert.equal(a[4].trials, 120);
  assert.equal(a[4].score, 0.83);
  assert.equal(a[4].metrics?.Ziplock, 5);
  assert.equal(a[4].metrics?.usageMissing, 2);
  assert.equal(a[4].metrics?.meanCost, undefined);
  assert.equal(a[4].cost, undefined);
  assert.equal(a[4].tokens, undefined);
  assert.equal(a[3].harness, 'Antigravity');
  assert.match(a[3].setting!, /Robotics plugin/);
  assert.equal(a[3].metrics?.cacheWriteTokens, undefined);
  assert.equal(a[3].metrics?.agentReviewed, 120);
  assert.equal(a[3].metrics?.estimatedCosts, 120);
});
test('Six Easy Tasks rejects unrelated nulls, changed billing, new systems and unbalanced trials', async () => {
  await assert.rejects(setRead(a => { a.runs[0].usage = null; }), /usage/);
  await assert.rejects(setRead(a => { a.runs[0].grading = 'Agent review'; }), /grading/);
  await assert.rejects(setRead(a => { a.runs[0].tokens = 100; }), /usage/);
  await assert.rejects(setRead(a => { a.runs[200].cost_is_estimate = false; }), /pricing/);
  await assert.rejects(setRead(a => { a.runs.pop(); }), /Incomplete/);
  await assert.rejects(setRead(a => { a.runs[1].trial = 1; }), /duplicate/);
  await assert.rejects(setRead(a => { a.models['claude-code-opus-5-6'] = 'Other'; }), /model/);
});
function testTable() {
  const row = (items: string[]) => '<tr>' + items.map(x => '<td>' + x + '</td>').join('') + '</tr>';
  return '<table>' + row(['Model','Val-Train','Val-Unseen','Test','Retention']) + row(Array(4).fill(['SR','Score']).flat()) +
    ['XVLA','InternVLA-A1','π 0 \\pi_{0}','π 0.5 \\pi_{0.5}'].map(name =>
      row([name,'11 ± 1','12 ± 1','13 ± 1','14 ± 1','27.6 ± 1.1','40.2 ± 0.9','0.8','0.9'])).join('') + '</table>';
}
function ebList() {
  return Array.from({length:17}, (_, i) => ({
    model_name: i ? 'Proxy ' + i : 'GPT-6-Astra-ICL', model_type: 'Agent', benchmark_type: 'ebench_generalist',
    submitter_name: 'Example team', status: '评测成功', success_rate: 0.4673, score: 0.6537, finish_time: '2026-09-17T02:14:31+08:00',
  }));
}
function ebRead(mutate?: (list: ReturnType<typeof ebList>) => void, repeat = false) {
  const list = ebList();
  mutate?.(list);
  return replay((url, init) => {
    assert.equal(url, 'https://internrobotics.shlab.org.cn/eval/api/v1/benchmark/rankingList/list');
    assert.equal(init?.method, 'POST');
    const body = JSON.parse(String(init?.body));
    assert.equal(body.benchmark_type, 'ebench_generalist');
    assert.equal(body.order_by, 'success_rate');
    assert.equal(body.page_size, 100);
    return JSON.stringify({ code: 0, data: { list: repeat || body.page_num === 1 ? list : [] } });
  }, () => eb.fetch());
}
test('EBench preserves API precision and keeps paper Test separate from validation and retention', async () => {
  const rows = await ebRead();
  assert.equal(rows.length,17);
  assert.equal(rows[0].submitter,'Example team');
  assert.equal(rows[0].score,46.73);
  assert.equal(rows[0].metrics?.partialScore,65.37);
  assert.equal(rows[0].model,'GPT-6 Astra');
  assert.equal(rows[0].date,'2026-09-17');
  assert.match(rows[0].setting!, /ICL/);
  const fixed = await replay(url => {
    assert.equal(url, 'https://arxiv.org/html/2606.18239');
    return testTable();
  }, () => paper.fetch());
  assert.equal(fixed.length, 4);
  assert.equal(fixed[0].trials, 3);
  assert.equal(fixed[0].metrics?.testSD, 1.1);
  assert.equal(fixed[0].metrics?.valTrain, 11);
  assert.equal(fixed[0].metrics?.retention, 0.8);
  assert.deepEqual(fixed.map(r => r.model), ['XVLA', 'InternVLA-A1', 'π0', 'π0.5']);
  assert.throws(() => parseEBenchHeadline(testTable().replace('27.6 ± 1.1', '27.6')), /measurement/);
  assert.equal(fixed[0].score,27.6);
  assert.equal(fixed[0].metrics?.partialScore,40.2);
});
test('EBench rejects missing rates, cross-benchmark results, bad dates and duplicates', async () => {
  await assert.rejects(ebRead(a => { a[1].score = 1.01; }), /rate/);
  await assert.rejects(ebRead(a => { a[2].benchmark_type = 'other'; }), /cohort/);
  await assert.rejects(ebRead(a => { a[3].finish_time = '2026-02-30T02:14:31+08:00'; }), /date/);
  await assert.rejects(ebRead(a => { a.pop(); }), /Incomplete/);
  await assert.rejects(ebRead(undefined,true), /cohort/);
});
function rcPage() {
  return Array.from({length:33},(_, rank) => ({
    rank, model_name: rank ? 'Policy '+rank : 'GPT-Ada', model_type: rank ? 'policy' : 'agent',
    submit_time: '2026-12-15 13:30:00', score: rank ? 0.39305 : 0.584,
    boards: rank ? ['dexmanip','finemanip','wbc','crsemb'].map(board => ({board,score:0.25})) : [],
  }));
}
function rcRead(mutate?: (a: ReturnType<typeof rcPage>) => void) {
  const items=rcPage();
  mutate?.(items);
  return replay(url => {
    assert.equal(url,'https://robocoliseum.ai/api/challenge/leaderboard/v2?page=1&per-page=100&model_type=all&sort=score&order=desc');
    return JSON.stringify({ page:1,per_page:100,total_pages:1,total:33,items });
  }, () => season.fetch());
}
test('Season II uses source overall, its decimal rounding and only ranked entries', async () => {
  const a = await rcRead();
  assert.equal(a.length,32);
  assert.equal(a[0].score,39.31);
  assert.equal(a[0].metrics?.dexmanip,25);
  assert.equal(a.some(x => x.model==='GPT-Ada'),false);
});
test('Season II rejects missing pages, Season I tracks and incomplete or duplicate rankings', async () => {
  await assert.rejects(rcRead(a => { a.pop(); }), /Incomplete/);
  await assert.rejects(rcRead(a => { a[1].boards[0].board='instruction'; }), /track/);
  await assert.rejects(rcRead(a => { a[1].boards[3].board='dexmanip'; }), /track/);
  await assert.rejects(rcRead(a => { a[4].rank=3; }), /rank/);
  await assert.rejects(rcRead(a => { a[2].boards=[]; }), /track/);
  await assert.rejects(rcRead(a => { a[2].model_name=a[1].model_name; }), /duplicate/);
});
