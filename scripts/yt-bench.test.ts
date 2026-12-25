import assert from 'node:assert/strict';
import test from 'node:test';
import { readYtBench } from './leaderboards/yt-bench.ts';

const models = [
  ['google/gemini-4-neon', 'Gemini 4 Neon'],
  ['anthropic/claude-fable-5.2', 'Claude Fable 5.2'],
  ['anthropic/claude-opus-5.5', 'Claude Opus 5.5'],
  ['openai/gpt-6-astra', 'GPT-6 Astra'],
  ['openai/gpt-6.2-sol', 'GPT-6.2 Sol'],
  ['qwen/qwen3.8-max', 'Qwen 3.8 Max'],
  ['xai/grok-4.7', 'Grok 4.7'],
  ['moonshotai/kimi-k3', 'Kimi K3'],
  ['z-ai/glm-5.3-flash', 'GLM-5.3 Flash'],
  ['qwen/qwen3-vl-30b', 'Qwen3-VL 30B'],
];
const channels = `@microsoftazure:8 @techwithtim:8 @samwitteveenai:8 @github:8 @nvidiadeveloper:5 @langchain:8
@servicenowcommunity:8 @microsoftlearn:8 @sanity_io:4 @googlecloudtech:8 @salesforceadmins:8 @vercelhq:6
@colemedin:8 @krishnaik06:6 @datadoghq:7 @letsgetrusty:8 @awsdevelopers:4 @claude:7 @sap:8 @netninja:5
@openai:8 @stripedev:8 @amazonwebservices:5 @bytegrad:8 @matlab:7 @confluent:5 @chromedevs:8
@abhishekveeramalla:7 @convex-dev:8 @microsoftdeveloper:8 @cncf:8 @flutterdev:8 @learnlinuxtv:7`.split(/\s+/);

function fixture() {
  const users = [['hitfactor', 'Hitfactor', 'specialized_system'], ...models.flatMap(([id, model]) => [
    [id, model, 'zero_shot_llm'], [id + '-context', model + ' (Context)', 'context_llm'],
  ])];
  const sites = channels.map((c, i) => {
    const [handle, n] = c.split(':');
    return '[`UC' + i + '`,`Name ' + i + '`,`' + handle + '`,' + n + ']';
  });
  let asset = 'var N=[' + sites.join(',') + '];function P(e,t){return t.map(t=>({channelAudit:N.map((e,n)=>{' +
    'let[r,i,a,o,s,c,l]=t.audit[n];return{channelId:e[0],channelName:e[1],handle:e[2],n:e[3],tauBAccuracy:r,' +
    'tiesHalfAccuracy:i,spearmanRho:a,permP:o,significant:s,commitSha:null,costUsd:c,latencyMs:l,status:`verified_baseline`}})}))}';
  for (const [i, tier] of ['T1_TITLE', 'T2_PACKAGE', 'T3_HOOK'].entries()) {
    const score = ['.4', '.5', '.6'][i];
    const rows = users.map(([id, name, kind]) => {
      const price = id === 'hitfactor' ? 'null' : '1e-5';
      const audit = sites.map(() => '[' + score + ',.51,-.2,.65,!1,' + price + ',100]');
      return '{entrantId:`' + id + '`,displayName:`' + name + '`,modelFamily:`test`,entrantTier:`' + kind + '`,' +
        'significantChannels:0,tauBAccuracy:' + score + ',tauBCi95:[.25,.7185],tiesHalfAccuracy:.51,topQuintile3xRate:.4,' +
        'topQuintile5xRate:.1,topQuintileFlopRate:0,costUsd:' + price + ',latencyMs:100,notes:`Test`,audit:[' + audit.join(',') + ']}';
    });
    asset += 'var R' + i + '=[' + rows.join(',') + '],S' + i + '=P(`' + tier + '`,R' + i + ');' +
      '{' + tier + ':{horizon:7,tier:`' + tier + '`,dataStatus:`baseline_preview`,cohortId:`2026-W47`,' +
      'evaluatedChannels:33,evaluatedVideos:235,summary:`Test`,entrants:S' + i + '}};';
  }
  const panels = users.slice(0, 5).map(([id, name, kind]) => {
    const display = kind === 'context_llm' ? 'With channel history' : id === 'hitfactor' ? 'Specialized' : 'No channel history';
    return '<button data-testid="pareto-point-' + id + '">' + name.replace(' (Context)', '') + ' ' + display +
      ' 50.0% 95% confidence interval [25.0%, 71.9%]</button>';
  });
  const page = '<div data-testid="track1-section" data-horizon="7" data-tier="T2_PACKAGE">' +
    '235 videos · 33 channels · 2026-W47 Show all 21 results ' + panels.join(' ') + '</div>';
  return { page, asset };
}

test('yt-bench uses the packaging tier and keeps both alternatives and all channel results separate', () => {
  const { page, asset } = fixture();
  const out = readYtBench(page, asset, m => m === 'Gemini 4 Neon' ? 'gemini-4-neon' : undefined, '2026-12-25');
  assert.equal(out.rows.length, 21);
  assert.equal(out.rows[0].cost, undefined);
  assert.equal(out.rows[1].cost, .00001);
  assert.equal(out.rows[2].setting, 'Context LLM');
  assert(out.rows.every(r => r.score === 50 && r.low === 25 && r.high === 71.85));
  const tables = out.tables['yt-bench'];
  assert.deepEqual(tables.map(t => t.rows.length), [21, 693, 693, 21, 693]);
  assert(tables[0].rows.every(r => r.values[0] === 40));
  assert(tables[3].rows.every(r => r.values[0] === 60));
  assert.equal(tables[2].rows.filter(r => r.model === 'gemini-4-neon').length, 66);
  const first = tables[2].rows.find(r => r.label === 'Hitfactor' && r.setting?.endsWith('@github'));
  assert.deepEqual(first?.values, [8, 50, 51, -.2, .65, 0, null, 100]);
});

test('yt-bench stops before mixing cohorts, configurations or conflicting numeric fields', () => {
  const { page, asset } = fixture();
  const read = (p: string, a: string) => readYtBench(p, a, () => undefined, '2026-12-25');
  for (const [from, to] of [
    ['235 videos', '243 videos'], ['71.9%', '71.8%'], ['With channel history', 'No channel history'],
  ]) assert.throws(() => read(page.replace(from, to), asset), /Review yt-bench/);
  for (const [from, to] of [
    ['evaluatedVideos:235', 'evaluatedVideos:243'], ['evaluatedChannels:33', 'evaluatedChannels:34'],
    ['tier:`T3_HOOK`', 'tier:`T1_TITLE`'], ['2026-W47', '2026-W48'], ['@github', '@another'],
    ['significantChannels:0', 'significantChannels:34'], ['.25,.7185', '.55,.7185'],
    ['topQuintile5xRate:.1', 'topQuintile5xRate:.9'], ['.65,!1', '.001,!1'], ['.65,!1', '.001,!0'],
    ['-.2,.65', '-1.2,.65'], ['.4,.51,-.2', '.95,.51,-.2'], ['context_llm', 'zero_shot_llm'],
    ['costUsd:1e-5', 'costUsd:null'], ['spearmanRho:a', 'spearmanRho:o'],
  ]) {
    const changed = asset.replace(from, to);
    assert.notEqual(changed, asset);
    assert.throws(() => read(page, changed), /Review yt-bench/, from);
  }
});
