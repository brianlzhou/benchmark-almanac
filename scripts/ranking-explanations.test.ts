import test from 'node:test';
import assert from 'node:assert/strict';
import gift from './leaderboards/gift-eval.ts';
import supergleber from './leaderboards/supergleber.ts';

test('offline and unrelated syncs can retain both scoring explanations before calling fetch', () => {
  assert.match(gift.headline!, /MASE rank.*100 or more to two significant digits/);
  assert.match(supergleber.headline!, /answer token F1 per question for MLQA and GermanQuAD/);
});

function giftGrids() {
  const headers = ['T', 'model', 'Precision', 'Type', 'Hub License', 'Hub ❤️', '#Params (B)', 'Organization', 'Test Leak.', 'Replication Code'];
  const groups = [
    ['Econ/Fin', 'Energy', 'Healthcare', 'Nature', 'Sales', 'Transport', 'Web/CloudOps'],
    ['Daily', 'Hourly', 'Minutely', 'Monthly', 'Quarterly', 'Secondly', 'Weekly', 'Yearly'],
    ['long', 'medium', 'short'], ['multivariate', 'univariate'],
  ];
  const metrics = [['MASE', 'MASE_Rank', 'CRPS', 'CRPS_Rank'],
    ...groups.map(names => names.flatMap(n => [n + ' (CRPS)', n + ' (MASE)', n + ' (Rank)']))];
  return metrics.map((cols, i) => {
    const data = Array.from({ length: 203 }, (_, j) => [
      'T', 'Method ' + j, '?', 'Type', '?', 0, 0, '?', 'No', 'No',
      ...(i ? cols.map(() => j + 1) : ['0.600', j + 1, 0.2, 1]),
    ]);
    return { headers: headers.concat(cols), data: i ? data.reverse() : data };
  });
}

test('GIFT-Eval joins all four breakdowns by model and rejects grid drift', async t => {
  let grids = giftGrids();
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    components: grids.map(value => ({ type: 'leaderboard', props: { value } })),
  }));
  const rows = await gift.fetch();
  assert.equal(rows.length, 203);
  assert.equal(rows[0].metrics?.MASE, 0.6);
  assert.equal(rows[0].metrics?.['Hourly (MASE)'], 1);
  assert.equal(rows[202].metrics?.['univariate (Rank)'], 203);
  assert.equal(Object.keys(rows[0].metrics!).length, 63);
  const parts = gift.parts;
  const reject = async () => {
    await assert.rejects(gift.fetch(), /Review published leaderboard/);
    assert.equal(gift.parts, parts);
    grids = giftGrids();
  };
  grids[1].data.pop();
  await reject();
  grids[2].data[0] = grids[2].data[1];
  await reject();
  grids[0].data[0] = grids[0].data[1];
  await reject();
  grids[3].headers[10] = 'Yearly (CRPS)';
  await reject();
  grids[0].data[0][10] = '';
  await reject();
  grids[4].data[0][8] = 'Yes';
  await reject();
  grids[1].data[0].pop();
  await reject();
});

test('SuperGLEBer requires a complete set of task scores per model and setting', async t => {
  const keys = [
    'toxic_comments', 'offensive_lang', 'db_aspect', 'hotel_aspect', 'polarity', 'query_ad', 'quest_ans', 'pawsx',
    'webcage', 'verbal_idioms', 'engaging_comments', 'factclaiming_comments', 'news_class', 'nli', 'argument_mining',
    'massive_intents', 'topic_relevance', 'ner_news', 'ner_europarl', 'ner_biofid', 'ner_wiki_news', 'ner_legal',
    'up_pos', 'up_dep', 'massive_seq', 'germeval_opinions', 'mlqa', 'germanquad', 'similarity_pawsx',
  ];
  const build = () => Array.from({ length: 46 }, (_, i): Record<string, unknown> => ({
    model: 'Entry ' + Math.floor(i / 2), setting: i % 2 ? 'lora' : 'qlora', num_params: '',
    ...Object.fromEntries(keys.map(k => [k, '0.5'])), mlqa: 0, germanquad: 1, similarity_pawsx: -0.1,
  }));
  let data = build();
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const rows = await supergleber.fetch();
  assert.equal(rows.length, 46);
  assert.equal(rows[0].params, undefined);
  assert.equal(rows[0].metrics?.qa, 50);
  assert.equal(rows[0].score, 35);
  const reject = async () => {
    await assert.rejects(supergleber.fetch(), /Review published leaderboard/);
    data = build();
  };
  for (const k of [...keys, 'model', 'setting']) {
    delete data[0][k];
    await reject();
  }
  for (const bad of ['0.4abc', '', null, false, -0.01, 1.001]) {
    data[0].germanquad = bad;
    await reject();
  }
  data[1].setting = data[0].setting;
  await reject();
  data.pop();
  await reject();
});
