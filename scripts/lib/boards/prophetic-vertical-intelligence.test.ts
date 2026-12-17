import { test } from 'node:test';
import assert from 'node:assert/strict';
import { propheticId, propheticTables, readProphetic } from './prophetic-vertical-intelligence.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';

const groups = [
  ['persona_100','wealth and luxury','Claude Fable 5.1|Kimi K3|GPT-5.2|Gemini 3.6 Flash|Claude Sonnet 4.6|Mistral Large 3|Sonar Reasoning Pro'],
  ['persona_200','professional wealth','Claude Fable 5.1|Nemotron Ultra|Claude Sonnet 4.6|Grok 4.6|Mistral Large 3|Sonar Reasoning Pro|Llama 4 Maverick'],
  ['ecology','building renovation','A|B|C|D|E'],
  ['geography','international taxation','A|B|C|D|E'],
];
const globalCsv = ['batch,domain,rank,model,bare_score,bare_score_status,orchestra_score,orchestra_gain,orchestra_status',
  ...groups.flatMap(([batch,domain,list], j) => list.split('|').map((name, i) =>
    [batch,domain,i+1,name,(80-i).toFixed(1),j<2?'measured':'calibrated_projection','99.1','12.7','modelled'].join(','))),
].join('\n');
const count = [[107,107,107,107],[78,39,39,15],[107,107,107,107],[89,88,86,83]];
const labCsv = ['model,condition,score,cost_per_response_usd,responses,status',
  ...['GPT-6 Astra','Claude Opus 5.5','Gemini 3.6 Flash','Nemotron 3 Ultra'].flatMap((name, j) =>
    ['alone','memory','atlas','memory_and_atlas'].map((c, i) => [name,c,'0.0','0.0554',count[j][i],'measured'].join(','))),
].join('\n');
const read = (g = globalCsv, l = labCsv) => propheticTables(g, l, () => 'candidate', '2026-12-17');

test('Prophetic keeps the measured Persona batches and four unequal Labs conditions separate', () => {
  const tables = read();
  checkMeasureTables(tables, new Set([propheticId]), new Set(['candidate']));
  const all = tables[propheticId];
  assert.deepEqual(all.map(t => t.rows.length), [7,7,4,4,4,4]);
  assert.equal(all[0].rows[0].values[0], 80);
  assert.equal(all[1].rows[1].model, undefined);
  assert.equal(all[0].rows[2].model, undefined);
  assert.deepEqual(all[5].rows[1].values, [0,15,0.0554]);
  assert(!all.some(t => t.rows.some(r => r.values.includes(99.1))));
});
test('Prophetic rejects a change to the measured scope, labels, cost, or response counts', () => {
  for (const bad of [globalCsv.replace('modelled','measured'),globalCsv.replace('calibrated_projection','measured'),
    globalCsv.replace('Kimi K3','GPT-5.2'),globalCsv.replace('80.0',''),globalCsv.replace('80.0','100.1'),
    globalCsv.replace('persona_100','persona_200'),globalCsv.replace('bare_score,','score,')]) assert.throws(() => read(bad));
  for (const bad of [labCsv.replace('15,measured','107,measured'),labCsv.replace('0.0554',''),labCsv.replace('measured','modelled'),
    labCsv.replace('alone','atlas'),labCsv.replace('GPT-6 Astra','GPT-6 Sol'),labCsv.split('\n').slice(0,-1).join('\n')]) assert.throws(() => read(globalCsv,bad));
});
test('Prophetic checks both pinned file hashes before emitting any table', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('changed'));
  await assert.rejects(readProphetic(() => undefined, '2026-12-17'), /hashes/);
});
