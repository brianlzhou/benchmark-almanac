import assert from 'node:assert/strict';
import test from 'node:test';
import omni from './leaderboards/medbench-opencompass-v6-omni.ts';
import atomic from './leaderboards/medbench-opencompass-v6-atomic.ts';
import { signedValues } from './lib/boards/medbench-v6.ts';

const url = 'https://medbench.opencompass.org.cn/api/v1/base/';
const period = (agents: boolean) => ({
  periodId: agents ? 13 : 12,
  version: 'v6',
  explain: agents ? 'arithmetic mean of the model’s scores across the five capability dimensions'
    : "arithmetic mean of a model's scores across the 3 capability dimensions",
  evaluationType: [{ value: 1, label: 'Leaderboard' },
    ...agents ? [] : [{ value: 2, label: 'Self-test Leaderboard' }]],
});
const sample = (agents: boolean, self = false, n = agents ? 5 : 8) => {
  const details = agents ? ['dataAgentDim', 'ragAgentDim', 'deepResearchDim', 'safetyAgentDim']
    : ['medVqaDim', 'medGenDim', 'medSeqImDim', 'medDiffDxDim', 'medTherapyDim', 'medCourseDim', 'medRealMmDim'];
  const fields = Object.entries((agents ? atomic : omni).parts!);
  const dimensions = agents ? [
    ['medLhabenchDim', 'MedLHAbench\n（Agent-as-a-Judge）'],
    ['dataAgentDim', 'DataAgent\n（Accuracy）'],
    ['ragAgentDim', 'RAGAgent\n（MAP&Agent-as-a-Judge）'],
    ['deepResearchDim', 'DeepResearch\n（SemRec&Agent-as-a-Judge）'],
    ['safetyAgentDim', 'SafetyAgent\n（Defense Success Rate）'],
  ] : [
    ['medVisualPerTxtDim', 'Medical Visual Perception and Text Extraction'],
    ['medCrossSemanticUnderstandDim', 'Multimodal Semantic Reasoning'],
    ['medClinicalSupportDim', 'Multimodal Clinical Decision Support'],
  ];
  const tableHeader = [
    { column: 'completionTokens', columnName: 'Completion Tokens' },
    { column: 'overallScore', columnName: 'Overall Score' },
    ...dimensions.map(([column, columnName]) => ({ column, columnName })),
  ];
  const list = Array.from({ length: n }, (_, i) => ({
    rank: agents ? i + 1 : undefined, genre: agents ? undefined : 3, isPublic: 1, status: 5, sourceType: 1,
    modelName: i ? 'Unlisted ' + i : 'DeepSeek-V4.1-Flash-1017', parametersScale: '1.8T',
    releasedAt: '2026-10-17 00:00:00', evaluationAt: self ? '2026-12-13 12:04:59' : '2026-12-13 10:23:33',
    completionTokens: self ? '213k' : '1234k',
    scores: { overallScore: self ? '48.0' : '68.0', ...Object.fromEntries(fields.map(([k]) => [k, self ? '48.0' : '68.0'])) },
    illusionScore: Object.fromEntries(details.map(k => [k, self ? '-4.01' : '-3.20'])),
  }));
  return { list, tableHeader, pageData: { page: 1, pageSize: 100, count: n } };
};

test('MedBench v6 keeps the omni and medical agent endpoints, periods and measures distinct', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  for (const agents of [false, true]) {
    const board = agents ? atomic : omni;
    const genre = agents ? 4 : 3;
    const info = period(agents);
    const main = sample(agents);
    const self = sample(false, true);
    const base = { page: 1, pageSize: 100, sort: '', sortField: '', sourceType: 0 };
    globalThis.fetch = async (input, init) => {
      if (String(input) === url + 'evaluation/period/list?genre=' + genre)
        return Response.json({ code: 0, data: { list: [info] } });
      assert.equal(String(input), url + (agents ? 'atomic' : 'evaluation') + '/list/v6');
      assert.equal(init?.method, 'POST');
      const q = JSON.parse(String(init?.body));
      const isSelf = q.evaluationType === 2;
      assert.deepEqual(q, agents ? base : { ...base, dimensionId: 0, evaluationType: isSelf ? 2 : 1, genre, periodId: 12 });
      return Response.json({ code: 0, data: isSelf ? self : main });
    };
    const read = () => board.fetchWithTables!(name => board.aliases?.[name], '2026-12-23');
    const { rows, tables } = await read();
    const results = tables[board.benchmark];
    assert.equal(rows.length, agents ? 5 : 8);
    assert.equal(rows[0].params, 1800);
    assert.equal(rows[0].score, 68);
    assert.equal(rows[0].reportedRelease, '2026-10-17');
    assert.equal(rows[0].date, '2026-12-13');
    assert.equal(rows[0].metrics?.completionThousands, 1234);
    assert.equal(rows[0].tokens, undefined);
    assert.equal(board.aliasesOnly, true);
    assert.equal(board.aliases?.['Doubao-Seed-2.1-pro-260915'], undefined);
    assert.equal(results.length, agents ? 1 : 3);
    const signed = results[agents ? 0 : 1];
    assert(signed.columns.every(c => c.kind === 'stat' && c.better === null));
    assert.equal(signed.rows[0].model, 'deepseek-v4-1-flash-1017');
    assert.equal(signed.rows[1].model, undefined);
    assert.equal(signed.rows[0].values[0], -3.2);
    if (!agents) {
      assert.equal(results[0].rows[0].values[0], 48);
      assert.equal(results[0].rows[0].values.at(-1), 213);
      assert.equal(results[2].rows[0].values[0], -4.01);
      const saved = self.list;
      self.list = main.list;
      await assert.rejects(read(), /same run/);
      self.list = saved;
    }
    const originalRow = main.list[0];
    const changes = [
      { isPublic: 0 }, { status: 2 }, { genre: 1 }, { parametersScale: '1.8M' },
      { rank: agents ? undefined : 12 }, { sourceType: 7 }, { releasedAt: '2026-09-01 00:00:00' },
      { evaluationAt: '2026-12-33 12:00:00' }, { completionTokens: '1.1M' }, { illusionScore: {} },
      { scores: { ...originalRow.scores, newField: '0' } }, { scores: { ...originalRow.scores, overallScore: '98.0' } },
      { modelName: main.list[1].modelName },
    ];
    for (const change of changes) {
      main.list[0] = Object.assign(structuredClone(originalRow), change);
      await assert.rejects(read(), /MedBench/);
    }
    main.list[0] = originalRow;
    main.tableHeader[2].columnName = agents ? 'MedLHAbench\n（Accuracy）' : 'Changed';
    await assert.rejects(read(), /headers changed/);
    main.tableHeader = sample(agents).tableHeader;
    main.pageData.count++;
    await assert.rejects(read(), /coverage/);
    info.periodId = 11;
    await assert.rejects(read(), /period/);
  }
});

test('MedBench retains zeroes and missing secondary values and rejects unrecognized fields', () => {
  assert.deepEqual(signedValues(1, { medHcDim: '0.00', medSpeQaDim: '-1.23' }).slice(0, 3), [0, null, -1.23]);
  for (const values of [undefined, {}, { medHcDim: '7%' }, { medHcDim: null }, { unexpected: '-0.01' }])
    assert.throws(() => signedValues(1, values));
  assert.throws(() => signedValues(4, { dataAgentDim: '-1.23' }));
});
