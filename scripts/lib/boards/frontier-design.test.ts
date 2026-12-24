import assert from 'node:assert/strict';
import test from 'node:test';
import { designData } from './frontier-design.ts';
import { slidesRows } from '../../leaderboards/frontier-design-slides.ts';

const keys = [
  'gpt-6.3-astra', 'gpt-6.2-astra', 'gemini-helium', 'gpt-6.2-sol', 'claude-opus-5.5', 'claude-fable-5.2',
  'claude-sonnet-5.5', 'gemini-4-neon', 'gemini-4-carbon', 'minimax-m4', 'qwen4-max', 'kimi-k3.1-pro',
  'mistral-5-flash', 'gpt-6.1-terra', 'mistral-5-nano', 'muse-wonder', 'grok-4.7', 'tencent-hy4',
];

function sample() {
  const models = keys.map((key, i) => ({
    key, name: 'Model ' + i, org: 'Lab', place: i + 1, games: 500, win: 50, winLo: 46, winHi: 54,
    elo: 1510 - i, eloLo: 1460 - i, eloHi: 1569 - i, ci: 55,
  }));
  const standings = models.map(m => ({ ...m, wins: 250, rate: 0.5, interval: [0.4563, 0.5437], ranked: true })).reverse();
  const grades = (score: number) => Object.fromEntries(keys.map((k, i) => [k, { score, decks: i ? 25 : 18 }]));
  return { models, standings, scores: { rubric: grades(60.5), slop: grades(98.7) } };
}
function source({ models, standings, scores }: ReturnType<typeof sample>) {
  return 'window.FDB_OURS={brand:{name:"Frontier Design Slides",shortName:"Slides"},meta:{models:18,briefs:25,votes:4500},' +
    'models:' + JSON.stringify(models) + ',scores:' + JSON.stringify(scores) + ',standings:' + JSON.stringify(standings) + '};';
}

test('Frontier Design reads minified data without evaluating expressions or converting text inside strings', () => {
  const field = 'models:[{name:"Test: [!0,.23]",golden:!1,cost:.29,range:[.1,.88]}]';
  assert.deepEqual(designData(field, 'models', '['), [{ name: 'Test: [!0,.23]', golden: false, cost: 0.29, range: [0.1, 0.88] }]);
  for (const js of ['models:[getResults()]', 'models:[{name:"bad"}', field + ',' + field, 'models:[]; other:[]; models:[]']) {
    assert.throws(() => designData(js, 'models', '['));
  }
});

test('Slides joins standings by key and preserves asymmetric bounds, percentages and incomplete deck counts', () => {
  const rows = slidesRows(source(sample()));
  assert.equal(rows.length, 18);
  assert.deepEqual(rows[0], {
    model: 'Model 0', score: 1510, low: 1460, high: 1569,
    metrics: { winRate: 50, winRateLow: 45.63, winRateHigh: 54.37, wins: 250, votes: 500, rubric: 60.5, percentile: 98.7, decks: 18 },
  });
});

test('Slides stops on a changed field, grading scope, vote total or participant', () => {
  const good = source(sample());
  for (const [from, to] of [
    ['Frontier Design Slides', 'Frontier Design Web'], ['votes:4500', 'votes:4501'], ['briefs:25', 'briefs:26'],
    ['"ranked":true', '"ranked":false'], ['"wins":250', '"wins":251'], ['"eloLo":1460', '"eloLo":1459'],
    ['"score":60.5', '"score":101'], ['"decks":18', '"decks":25'], ['"decks":18', '"decks":null'],
    ['"win":50', '"win":51'], ['"name":"Model 0"', '"name":"Model 1"'], ['"rate":0.5', '"rate":0.50001'],
    ['"key":"gpt-6.3-astra"', '"key":"gpt-6.2-astra"'], ['"interval":[0.4563,0.5437]', '"interval":[0.5,0.1]'],
  ]) {
    assert.ok(good.includes(from));
    assert.throws(() => slidesRows(good.replace(from, to)), /Frontier Design Slides/, from);
  }
  assert.throws(() => slidesRows(good.replaceAll('gpt-6.3-astra', 'other')), /launch cohort/);
});
