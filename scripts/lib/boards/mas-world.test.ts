import test from 'node:test';
import assert from 'node:assert/strict';
import board, { masWorldRows } from '../../leaderboards/mas-world.ts';

const page = [
  '<section id="leaderboard"><button data-view="mas">MAS</button><button data-view="sas">SAS</button>',
  '<button data-view="compare">MAS vs. SAS</button>',
  'Block Hit Rate BHR The percentage of target blocks placed correctly at their specified positions.',
  'View Hit Rate VHR The average visual match across five views of the build. Each view counts equally.</section>',
  '<script>',
  'const results=[',
  "['GPT-6.2 Astra','gpt',[41.1234,32.4567]],",
  "['GPT-6.2 Sol','gpt',[18,22],[0,0]],",
  "['Gemini 4 Carbon','gemini',[10,7]],",
  "['Gemini 4 Neon','gemini',[3,5]],",
  "['Claude Opus 5.5','claude',[25,11]],",
  "['Kimi K3.1','kimi',[7,8],[6,7]],",
  "['DeepSeek-V4-Pro','deepseek',[3,4],[1,2]],",
  "['GLM-5.3','glm',[2,4],[4,6]],",
  "['Qwen4-Max','qwen',[5,5],[0.02,1.5]],",
  "['Grok 4.7','grok',[4.7697,6.3175],[5.83,7.51]]",
  '].map(([name,logo,mas,sas])=>{ const score=([bhr,vhr])=>({bhr,vhr});',
  'return {name,logo,mas:mas&&score(mas),sas:sas&&score(sas)}; });',
  "let view='mas',sort='bhr',dir=-1;",
  "['Model','BHR (%)','VHR (%)']; data.push([m.name,m[view].bhr,m[view].vhr]);",
  '</script>',
].join('\n');

test('MAS-World keeps MAS and SAS separate with exact percentages and no inferred budget', () => {
  const rows = masWorldRows(page);
  assert.equal(rows.length, 16);
  assert.equal(rows.filter(r => r.setting === 'MAS').length, 10);
  assert.equal(rows.filter(r => r.setting === 'SAS').length, 6);
  assert.deepEqual(rows[0], {model:'GPT-6.2 Astra', setting:'MAS', score:41.1234, metrics:{vhr:32.4567}, preserveSourceNumbers:true});
  assert.deepEqual(rows.filter(r => r.model === 'GPT-6.2 Sol').map(r => [r.setting, r.score, r.metrics?.vhr]), [['MAS',18,22],['SAS',0,0]]);
  assert.deepEqual(rows.filter(r => r.model === 'Grok 4.7').map(r => [r.setting, r.score, r.metrics?.vhr]),
    [['MAS',4.7697,6.3175],['SAS',5.83,7.51]]);
  assert.equal(rows.filter(r => r.model === 'Kimi K3.1').length, 2);
  assert.equal(Object.hasOwn(board.aliases, 'Kimi K3.1'), false);
  assert.equal(board.aliasesOnly, true);
});
test('MAS-World follows publisher updates without running scripts', () => {
  assert.equal(masWorldRows(page.replace('41.1234', '53.2071') + '<script>throw 1</script>')[0].score, 53.2071);
});
for (const [what, before, after] of [
  ['a relabeled view','data-view="mas"','data-view="single"'],
  ['a different denominator','five views','six views'],
  ['the wrong headline',"sort='bhr'","sort='vhr'"],
  ['a unit change','BHR (%)','BHR (fraction)'],
  ['reversed systems','name,logo,mas,sas','name,logo,sas,mas'],
  ['reversed fields','[bhr,vhr]','[vhr,bhr]'],
  ['a changed export','m[view].bhr','m[view].vhr'],
  ['a duplicate','GPT-6.2 Astra','GPT-6.2 Sol'],
  ['a new snapshot','Kimi K3.1','Kimi K3.1 Pro'],
  ['a provider change',"'grok'","'glm'"],
  ['a missing SAS result','[6,7]','null'],
  ['a missing Grok MAS result','[4.7697,6.3175]','null'],
  ['an unexpected SAS result','[10,7]]','[10,7],[9,3]]'],
  ['an incomplete pair','[6,7]','[6]'],
  ['a quoted score','[6,7]',"['6',7]"],
  ['an impossible rate','[6,7]','[6,101]'],
  ['a script expression','[6,7]','[6,1+2]'],
]) test('MAS-World rejects ' + what, () => assert.throws(() => masWorldRows(page.replace(before, after)), /MAS-World/));
test('MAS-World rejects duplicate pages', () => assert.throws(() => masWorldRows(page + page), /MAS-World/));
