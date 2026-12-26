import test from 'node:test';
import assert from 'node:assert/strict';
import board, { peerEvalRows } from '../../leaderboards/peereval.ts';

const roster = [
  ['claude-opus-5-5','Claude Opus 5.5','Anthropic'],
  ['glm-5.3','GLM-5.3','Zhipu AI'],
  ['gpt-6-astra','GPT-6 Astra','OpenAI'],
  ['kimi-k3','Kimi K3','Moonshot AI'],
  ['grok-4.6','Grok 4.6','xAI'],
  ['qwen3.8-27b','Qwen3.8-27B','Alibaba'],
  ['muse-glimmer-30b','Muse Glimmer 30B','Meta'],
];
const cats = Object.entries({overall:'Overall',hle:'HLE',arena:'Arena-Hard v2',eq:'EQ-Bench Creative v3'}).map(([key,label]) => ({key,label}));
const models = roster.map(([key,name,org], i) => ({
  key,name,org,icon:'icon',short:name,overall:0.5345,hle:0.4,arena:0.5,eq:0.6,weight:i===6 ? 0 : i===0 ? 0.25 : 0.15,bias:i===0 ? -2.3 : 0,
}));
const matrix = roster.map((_,i) => roster.map((_,j) => i === j ? null : i < j ? 0.7432 : 0.2568));
const byModel = (triple:number[]) => Object.fromEntries([...roster].reverse().map(([key]) => [key,
  Object.fromEntries(cats.map(c => [c.key,triple]))]));
const page = [
  'Models are ranked by PRD Peer Rank score.',
  '<script>',
  '// PRD score over all three benchmarks, 1,000 resamples of questions, 95% bootstrap intervals',
  '// [low, high, rank_ub] [elo, 95% CI low, high] ties = half, same order as MODELS',
  '// every pair is judged in both display orders.',
  'var MODELS = ' + JSON.stringify(models).replace(/"([a-z]+)":/g, '$1:') + ';',
  'var CATS = ' + JSON.stringify(cats) + ';',
  'var CI = ' + JSON.stringify(byModel([0.3123,0.7654,1])) + ';',
  'var ELO = ' + JSON.stringify(byModel([870,860,880])) + ';',
  'var PAIR = ' + JSON.stringify(matrix) + ';',
  'PAIR[r][c]; m.bias.toFixed(1) + " pp";',
  '</script>',
].join('\n');

test('PeerEval uses PRD for the whole panel, joins keyed intervals and respects positional comparisons', () => {
  const rows = peerEvalRows(page);
  assert.equal(rows.length,7);
  assert.deepEqual(rows.map(r => r.model),roster.map(r => r[1]));
  const r = rows[0];
  assert.deepEqual([r.score,r.low,r.high],[0.5345,0.3123,0.7654]);
  assert.deepEqual([r.metrics?.hle,r.metrics?.arena,r.metrics?.eq],[0.4,0.5,0.6]);
  assert.deepEqual([r.metrics?.selfBias,rows[6].metrics?.judgeWeight],[-2.3,0]);
  assert.deepEqual([r.metrics?.vs_glm,rows[1].metrics?.vs_opus],[0.7432,0.2568]);
  assert.equal(Object.hasOwn(r.metrics!, 'vs_opus'),false);
  assert.equal(board.aliases['Muse Glimmer 30B'],'muse-glimmer');
  assert.equal(board.aliases['Qwen3.8-27B'],'qwen-3-8-27b');
  assert.equal(Object.keys(r.metrics!).length,33);
});
test('PeerEval preserves a new scoped rating for the last model with the first keyed interval', () => {
  const rows = peerEvalRows(page.replace('[870,860,880]','[912,899,922]') + '<script>throw 1</script>');
  assert.deepEqual(rows.map(r => r.metrics?.elo),[870,870,870,870,870,870,912]);
});
for (const [what, from, to] of [
  ['an alternate headline','PRD Peer Rank score','Elo'],
  ['a change to the confidence level','95% bootstrap','90% bootstrap'],
  ['swapped fields','low, high','high, low'],
  ['a non-bootstrap interval','1,000 resamples','250 resamples'],
  ['a new tie policy','ties = half','ties = zero'],
  ['a unit change','" pp','" %'],
  ['a changed panel','both display orders','one display order'],
  ['a version change','Kimi K3','Kimi K3.1'],
  ['a provider change','Meta','Alibaba'],
  ['a different tab','Arena-Hard v2','Arena-Hard v3'],
  ['a repeated property','overall:0.5345','overall:0.123,overall:0.5345'],
  ['a duplicate model declaration','var MODELS =','var MODELS = [];\nvar MODELS ='],
  ['a different keyed model','"muse-glimmer-30b":','"muse-glimmer-1.5":'],
  ['a PRD interval excluding the score','0.3123,0.7654','0.3123,0.4'],
  ['an inconsistent rank bound','0.7654,1','0.7654,2'],
  ['an inverted Elo interval','870,860,880','870,880,860'],
  ['a missing subject interval','"hle":[0.3123,0.7654,1],',''],
  ['non-numeric scores','overall:0.5345','overall:"0.5345"'],
  ['a script expression','overall:0.5345','overall:readScore()'],
  ['a missing matrix column','null,0.7432,','null,'],
  ['a self comparison','null,0.7432','0.5,0.7432'],
  ['noncomplementary comparisons','0.7432','0.7435'],
  ['weights that do not sum to one','weight:0.25','weight:0.28'],
  ['an impossible bias','bias:-2.3','bias:-112'],
]) test('PeerEval rejects ' + what, () => assert.throws(() => peerEvalRows(page.replace(from,to)), /PeerEval/));
test('PeerEval rejects duplicate pages', () => assert.throws(() => peerEvalRows(page + page), /PeerEval/));
