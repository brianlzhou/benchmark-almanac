import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/mveb.ts';

// Synthetic scores make the task means independent of the Elo ordering.
function fixture() {
  const names = [
    'LCO-Embedding/LCO-Embedding-Omni-7B', 'jinaai/jina-embeddings-v5.1-omni-small',
    'Haon-Chen/e5-omni-7B', 'LCO-Embedding/LCO-Embedding-Omni-3B',
    'encord-team/ebind-audio-vision', 'encord-team/ebind-full',
    'Tevatron/OmniEmbed-v0.1', 'facebook/pe-av-large',
    'BidirLM/BidirLM-Omni-2.5B-Embedding', 'facebook/pe-av-base',
    'facebook/pe-av-small', 'Haon-Chen/e5-omni-3B',
    'jinaai/jina-embeddings-v5.1-omni-nano', 'jinaai/jina-embeddings-v5-omni-small',
    'nvidia/omni-embed-nemotron-3b', 'jinaai/jina-embeddings-v5-omni-nano',
    'Qwen/Qwen2.5-Omni-7B', 'Qwen/Qwen2.5-Omni-3B',
  ];
  const taskTypes = ['Any2AnyRetrieval', 'VideoClustering', 'VideoClassification', 'VideoCentricQA', 'VideoPairClassification', 'VideoZeroshotClassification'];
  const metric = ['ndcg_at_10', 'v_measure', 'accuracy', 'accuracy', 'max_ap', 'accuracy'];
  const tasksMeta = [
    ...[
      'AVMemeExamAT2VRetrieval', 'ActivityNetCaptionsT2VRetrieval', 'AudioCapsAVVA2TRetrieval',
      'AudioCapsAVVT2ARetrieval', 'MSVDT2VRetrieval', 'VALOR32KT2VARetrieval',
      'VATEXV2ARetrieval', 'VATEXVA2TRetrieval', 'VGGSoundAVA2VRetrieval',
      'YouCook2T2VARetrieval',
    ].map(name => ({ name, type: taskTypes[0], mainScore: metric[0] })),
    ...[
      'MELDEmotionAudioVideoClustering', 'MusicAVQACLSAudioVideoClustering',
    ].map(name => ({ name, type: taskTypes[1], mainScore: metric[1] })),
    ...[
      'AVEDatasetClassification', 'AVMemeAudioVideoClassification', 'BreakfastClassification',
      'Kinetics700VA', 'RAVDESSAVClassification', 'UCF101VideoAudioClassification',
    ].map(name => ({ name, type: taskTypes[2], mainScore: metric[2] })),
    ...[
      'EgoSchemaVideoCentricQA',
    ].map(name => ({ name, type: taskTypes[3], mainScore: metric[3] })),
    ...[
      'HumanAnimalCartoonVAPairClassification', 'MusicAVQAVAPairClassification',
    ].map(name => ({ name, type: taskTypes[4], mainScore: metric[4] })),
    ...[
      'HMDB51ZeroShot', 'WorldSenseAudioVideoZeroShot',
    ].map(name => ({ name, type: taskTypes[5], mainScore: metric[5] })),
  ];
  const tasks = tasksMeta.map(t => t.name);
  const rows = names.map((name, index) => {
    const rank = index === 5 ? 5 : index + 1;
    const btScore = 1500 - rank;
    const attrs = { activeParamsB: 1, totalParamsB: 2, maxTokens: 256, embeddingDim: 512, zeroShotPct: -1 };
    return {
      model: { name, url: 'https://huggingface.co/' + name, openWeights: true, license: 'mit', releaseDate: '2026-01-01',
        instructionTuned: true, memoryUsageMb: 3500, opennessScore: 4, ...attrs },
      ...attrs, rank, btScore, btScoreLow: btScore - 10, btScoreHigh: btScore + 10,
      meanTask: 0.5 as number | null, meanTaskType: 0.5 as number | null, meanPublic: null, meanPrivate: null,
      scoresByTask: Object.fromEntries(tasks.map(t => [t, 0.5])),
      scoresByTaskType: Object.fromEntries(taskTypes.map(t => [t, 0.5])), scoresByCustomGroup: {}, trainedOnTasks: [],
    };
  });
  return { benchmarkName: 'MVEB(v1)', tasks, tasksMeta, taskTypes, rows, customGroupings: [],
    aggregations: ['mean_task', 'mean_task_type', 'task_types'] };
}

test('MVEB retains tied Elo scores and excludes partial submissions even when they carry a rating', async t => {
  const data = fixture();
  const r = structuredClone(data.rows[0]);
  r.model.name = 'other/partial';
  r.model.url = 'https://github.com/other/model';
  r.rank = 19;
  r.btScore = 1800; r.btScoreLow = 1790; r.btScoreHigh = 1810;
  r.meanTask = r.meanTaskType = null;
  r.scoresByTask = { BreakfastClassification: 0.55 };
  r.scoresByTaskType = {};
  data.rows.unshift(r);
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const rows = await board.fetch();
  assert.equal(rows.length, 18);
  assert.equal(rows[0].score, 1499);
  assert.equal(rows[0].low, 1489);
  assert.equal(rows[0].high, 1509);
  assert.equal(rows[0].metrics?.BreakfastClassification, 0.5);
  assert.equal(rows[0].metrics?.VideoClassification, 0.5);
  assert.equal(rows[0].metrics?.zeroShotPct, undefined);
  assert.equal(rows[0].metrics?.meanTask, 50);
  assert.equal(rows[0].metrics?.meanTaskType, 50);
  assert.equal(board.measures?.meanTask, 'mean-task');
  assert.equal(rows[4].score, rows[5].score);
  r.meanTask = 0.55;
  await assert.rejects(board.fetch(), /Partial MVEB/);
});

test('MVEB rejects changes to the suite, cohort, means, intervals or order', async t => {
  let data = fixture();
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  for (const mutate of [
    () => { data.benchmarkName = 'MVEB(video, v1)'; },
    () => { data.tasksMeta[0].mainScore = 'accuracy'; },
    () => { data.rows[0].model.name = 'other/model'; data.rows[0].model.url = 'https://huggingface.co/other/model'; },
    () => { delete data.rows[0].scoresByTask.HMDB51ZeroShot; },
    () => { data.rows[0].scoresByTaskType.VideoClassification = 0.6; },
    () => { data.rows[0].meanTask = 0.7; },
    () => { data.rows[0].meanTaskType = 0.7; },
    () => { data.rows[0].btScoreLow = 1550; },
    () => { data.rows[0].rank = 2; },
  ]) {
    data = fixture();
    mutate();
    await assert.rejects(board.fetch(), /MVEB/);
  }
});
