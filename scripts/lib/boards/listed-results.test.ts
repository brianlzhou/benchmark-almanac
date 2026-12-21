import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readOneMillion } from '../../leaderboards/onemillion-bench.ts';
import { readAgentExams } from '../../leaderboards/standardized-agent-exams-kaggle.ts';
import { scoreValues } from '../score-precision.ts';

function million() {
  return {
    meta: { pagination: { start: 0, total: 13, limit: 100 } },
    data: Array.from({ length: 13 }, (_, i) => ({
      id: i + 1, type: 'Base', passRate: i ? 15.3 : 26, average: i ? 43.7 : 49.4, economicValue: i ? '189429' : '284254',
      publishedAt: i ? '2026-07-23T00:00:00.000Z' : '2026-09-21T01:01:01.332Z',
      model: { name: i < 2 ? 'DeepSeek-v4-pro' : 'Model ' + i, releaseDate: '2026-04-24', pricingInput: 0, pricingOutput: 3.51 },
    })),
  };
}

test('xbench uses the entry publication day to separate reports without inventing a run date', () => {
  const [later, earlier] = readOneMillion(million());
  assert.equal(later.model, earlier.model);
  assert.deepEqual([later.setting, earlier.setting], ['Base · published 2026-09-21', 'Base · published 2026-07-23']);
  assert.equal(later.date, undefined);
  assert.equal(earlier.reportedRelease, '2026-04-24');
  assert.equal(scoreValues(later, false).metrics.value, 284254);
  assert.equal(scoreValues(earlier, false).metrics.value, 189429);
  assert.equal(later.metrics?.priceIn, 0);
});

test('OneMillion rejects incomplete pages, duplicate observations and malformed cells', () => {
  const mutations: ((x: ReturnType<typeof million>) => void)[] = [
    x => { x.meta.pagination.start = 2; }, x => { x.meta.pagination.total++; }, x => { x.meta.pagination.limit = 10; },
    x => { x.data.pop(); x.meta.pagination.total--; }, x => { x.data[0].id = 2; },
    x => { x.data[0].publishedAt = x.data[1].publishedAt; }, x => { x.data[0].publishedAt = '2026-02-31T12:00:00Z'; },
    x => { x.data[0].passRate = NaN; }, x => { x.data[0].average = 105; },
    x => { x.data[0].economicValue = ' '; }, x => { x.data[0].model.pricingInput = -1; },
    x => { x.data[0].model.name = ''; }, x => { x.data[0].type = 'Team'; },
  ];
  for (const change of mutations) {
    const input = million();
    change(input);
    assert.throws(() => readOneMillion(input), /OneMillion/);
  }
});

test('Kaggle retains the best exam score and exam count for each distinct agent in its top 25', () => {
  const agents = Array.from({ length: 25 }, (_, i) =>
    ({ agentName: 'Agent ' + i, model: 'Example', bestScore: i ? 100 : 0, totalExams: i + 1 }));
  const rows = readAgentExams({ agents, totalCount: 547 });
  assert.equal(rows.length, 25);
  assert.equal(rows[0].score, 0);
  assert.equal(rows[24].metrics?.totalExams, 25);
  assert.equal(rows[24].harness, 'Agent 24');
  assert.throws(() => readAgentExams({ agents: agents.slice(1), totalCount: 547 }));
  assert.throws(() => readAgentExams({ agents, totalCount: 15 }));
  for (const invalid of [
    { agentName: 'Agent 1' }, { model: ' ' }, { totalExams: 0 }, { totalExams: 2.3 }, { bestScore: 101 }, { bestScore: NaN },
  ]) assert.throws(() => readAgentExams({ agents: [{ ...agents[0], ...invalid }, ...agents.slice(1)], totalCount: 547 }));
});
