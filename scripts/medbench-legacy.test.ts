import test from 'node:test';
import assert from 'node:assert/strict';
import { makeResolver } from './lib/models.ts';
import { fetchMedBenchPeriod } from './lib/boards/lb-ps-pub-medbench.ts';
import second from './leaderboards/medbench-opencompass-2.ts';
import third from './leaderboards/medbench-opencompass-3.ts';

function fixture() {
  return {
    modelName: 'Grok-2', releasedAt: '2024-08-13 00:00:00', evaluationAt: '2025-08-13 04:34:49',
    genre: 1, status: 5, isPublic: 1, sourceType: 2, parametersScale: 'N/A',
    scores: { overallScore: '78.5', medKnowledgeDim: '80.8', medLangGenDim: '77.7',
      medComplexInferDim: '79.5', medSeeDim: '77.7', medSafetyEthicsDim: '77.1' },
  };
}

function serve(official: ReturnType<typeof fixture>[], submitted: ReturnType<typeof fixture>[] = []) {
  globalThis.fetch = async (_url, init) => {
    const q = JSON.parse(String(init?.body));
    assert.ok(q.evaluationType === 3 || q.evaluationType === 1);
    const list = q.evaluationType === 3 ? official : submitted;
    return Response.json({ code: 0, data: { list, pageData: { count: list.length } } });
  };
}

test('MedBench v3 resolves the reported release independently of the evaluation day', async t => {
  const fetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetch; });
  const run = fixture();
  const other = { ...run, modelName: 'Llama-3.3' };
  serve([other, run]);
  const rows = await fetchMedBenchPeriod('v3', 3, 2);
  const resolve = makeResolver(third.aliases);
  assert.equal(resolve(rows[1].model, rows[1].date)?.id, 'grok-2-aug-2024');
  assert.equal(rows[1].reportedRelease, '2024-08-13');
  assert.equal(rows[1].date, '2025-08-13');
  assert.equal(rows[1].score, 78.5);
  assert.deepEqual(rows[1].metrics, { medKnowledge: 80.8, medLangGen: 77.7, medComplexInfer: 79.5,
    medSee: 77.7, medSafetyEthics: 77.1 });
  assert.equal(rows[0].model, other.modelName);
  assert.equal(rows[0].reportedRelease, undefined);
  // A bare alias would also rewrite an unverified entry during offline rematching.
  assert.equal(third.aliases?.['Grok-2'], undefined);
  assert.equal(second.aliases?.['Grok-2'], undefined);
  serve([{ ...run, modelName: 'Llama 3.3' }]);
  assert.equal((await fetchMedBenchPeriod('v2', 2, 1))[0].model, 'Llama 3.3');
});

test('MedBench v3 rejects missing, moved, duplicate and inconsistent Grok-2 evidence', async t => {
  const fetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetch; });
  const run = fixture();
  const reject = () => assert.rejects(fetchMedBenchPeriod('v3', 3, 1), /MedBench v3 Grok-2/);
  serve([], [run]);
  await reject();
  serve([run, { ...run }]);
  await reject();
  serve([run], [{ ...run, modelName: 'Grok 2' }]);
  await reject();
  for (const change of [{ releasedAt: '' }, { releasedAt: '2024-12-12 00:00:00' },
    { evaluationAt: '2025-02-30 00:00:00' }, { evaluationAt: '2024-08-12 23:59:59' },
    { modelName: 'Grok-2 mini' }, { sourceType: 1 }, { status: 1 }, { isPublic: 0 }, { genre: 2 },
    { scores: { ...run.scores, medSeeDim: '' } }]) {
    serve([{ ...run, ...change }]);
    await reject();
  }
});
