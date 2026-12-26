import test from 'node:test';
import assert from 'node:assert/strict';
import gift from './leaderboards/gift-eval.ts';
import supergleber from './leaderboards/supergleber.ts';

test('offline and unrelated syncs can retain both scoring explanations before calling fetch', () => {
  assert.match(gift.headline!, /MASE rank.*Lower ranks.*test leakage/);
  assert.match(supergleber.headline!, /answer token F1 per question for MLQA and GermanQuAD/);
});

function giftData() {
  const models = Array.from({ length: 211 }, (_, i) => ({
    model: i ? 'Method ' + i : 'Seasonal_Naive', org: 'R&D <Lab>', url: '', code: '', type: 'statistical',
    leakage: i === 1 ? 'Yes' : 'No', replication: ['Yes', 'No', 'API'][i % 3],
  }));
  const groups = {
    overall: ['All'], domain: ['Econ/Fin', 'Energy', 'Healthcare', 'Nature', 'Sales', 'Transport', 'Web/CloudOps'],
    frequency: ['Daily', 'Hourly', 'Minutely', 'Monthly', 'Quarterly', 'Secondly', 'Weekly', 'Yearly'],
    term_length: ['Long', 'Medium', 'Short'], univariate: ['Multivariate', 'Univariate'],
  };
  const scores = Object.fromEntries(Object.entries(groups).map(([key, labels]) => [key,
    Object.fromEntries(labels.map((label, j) => [label, Object.fromEntries(models.map(({ model }, i) => [model, {
      MASE: i ? 0.6 + j : 1, CRPS: i ? 0.3123456789 : 1,
      MASE_Rank: i + 1, CRPS_Rank: 211 - i,
    }]).reverse())])),
  ]));
  return { models, scores };
}

test('GIFT-Eval joins all five views by model and preserves both ranks and full precision', async t => {
  const data = giftData();
  const encode = () => JSON.stringify(data).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  let payload = encode();
  let extra = false;
  t.mock.method(globalThis, 'fetch', async () => {
    const props = { elem_id: 'gift-board', value: '<div hidden id="gift-data">' + payload + '</div>' };
    const view = { type: 'html', props };
    return Response.json({ components: extra ? [view, view] : [view] });
  });
  const rows = await gift.fetch();
  assert.equal(rows.length, 211);
  assert.equal(rows[1].model, 'Method 2');
  assert.equal(rows[1].score, 3);
  assert.equal(rows[1].submitter, 'R&D <Lab>');
  assert.equal(rows[1].preserveSourceNumbers, true);
  assert.equal(rows[1].metrics?.CRPS, 0.3123456789);
  assert.equal(rows[1].metrics?.['Hourly (MASE)'], 1.6);
  assert.equal(rows[1].metrics?.['long (MASE_Rank)'], 3);
  assert.equal(rows[1].metrics?.['univariate (Rank)'], 209);
  assert.equal(rows[210].setting, 'Test Leak.: Yes');
  assert.equal(Object.keys(rows[1].metrics!).length, 83);
  const parts = gift.parts;
  assert.equal(Object.keys(parts!).length, 80);
  assert.deepEqual(parts!['long (Rank)'], { name: 'long (CRPS rank)', group: 'Term Length', better: 'lower' });
  assert.ok(Object.values(parts!).every(p => typeof p !== 'string' && p.better === 'lower'));
  const reject = async () => {
    await assert.rejects(gift.fetch(), /Review published leaderboard/);
    assert.equal(gift.parts, parts);
  };
  extra = true;
  await reject();
  extra = false;
  const original = payload;
  for (const [from, to] of [
    ['"replication":"Yes"', '"replication":"unknown"'],
    ['"leakage":"No"', '"leakage":"N/A"'],
    ['"Method 1"', '"Method 2"'],
    ['"Daily"', '"Unknown"'],
    ['"Univariate"', '"Missing"'],
    ['"MASE":0.6', '"MASE":null'],
    ['"MASE":0.6', '"MASE":0.2,"MASE":0.6'],
    ['"CRPS_Rank":1}', '"CRPS_Rank":0}'],
    ['"MASE_Rank":211', '"MASE_Rank":212'],
    ['"CRPS":1,', '"CRPS":0.99,'],
    ['"CRPS_Rank":1}', '"Unknown":1}'],
  ]) {
    payload = original.replace(from, to);
    assert.notEqual(payload, original);
    await reject();
  }
  payload = original.replace(/"Method 210":\{[^}]+\},/, '');
  assert.notEqual(payload, original);
  await reject();
  payload = original.replace(/"Method 210":/g, '"New label":');
  await reject();
  data.models.pop();
  payload = encode().replace(/"Method 210":\{[^}]+\},/g, '').replace(/"MASE_Rank":211/g, '"MASE_Rank":210')
    .replace(/"CRPS_Rank":211/g, '"CRPS_Rank":210');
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
