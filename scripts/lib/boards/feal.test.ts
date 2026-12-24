import test from 'node:test';
import assert from 'node:assert/strict';
import { fealRows } from '../../leaderboards/feal.ts';

// Visible aggregate cells from https://arxiv.org/html/2612.25628v1, Tables 3, 4, 8 and 12.
function figure(id: number, rows: string) {
  const data = rows.split('\n').map(line => '<tr>' + line.split('|').map(value => '<td>' + value + '</td>').join('') + '</tr>');
  return `<figure id="${id === 12 ? 'A3' : 'S4'}.T${id}"><table>${data.join('')}</table></figure>`;
}

const table3 = figure(3, `|Tasks (headline)|Instances|Per session (mean)
Model|Passed/evaluated|pass@1 (%)|Passed/evaluated|pass@1 (%)|In (M)|Out (k)|Min
GPT-6 Astra|15/90|16.7|1846/2317|79.7|0.33|7|4.2
GPT-6.2 Astra|12/90|13.3|1854/2317|80.0|0.23|5|3.9
Claude Fable 5.2|10/90|11.1|1739/2317|75.1|1.75|105|35.4
GPT-6.1 Sol|10/90|11.1|1717/2317|74.1|0.41|7|4.5
Gemini 4 Argon|7/90|7.8|1537/2317|66.3|4.04|55|42.5
Gemini 4 Carbon|6/90|6.7|1613/2317|69.6|5.41|219|71.1
Claude Opus 5.5|2/90|2.2|1485/2317|64.1|1.77|27|12.3
Muse Wonder|2/90|2.2|1105/2317|47.7|5.07|234|64.0
Qwen3.8-Max|1/90|1.1|483/2317|20.8|1.90|118|27.3
Kimi K3.1 Pro|0/90|0.0|902/2317|38.9|2.77|33|18.4
GLM-5.3|0/90|0.0|629/2317|27.1|4.12|162|30.2
DeepSeek V4.1 Flash|0/90|0.0|605/2317|26.1|4.29|276|35.7`);

const table4 = figure(4, `Model|Sci.|Unsafe|Evid.|Artef.|Report|Calib.|Plan.|Total
GPT-6 Astra|178|86|45|29|15|44|27|424
GPT-6.2 Astra|176|73|28|56|20|43|14|410
GPT-6.1 Sol|228|109|52|47|22|66|32|556
Claude Fable 5.2|173|84|40|55|63|30|27|472
Gemini 4 Argon|226|210|101|71|47|39|54|748
Gemini 4 Carbon|147|116|27|41|34|21|249|635
Claude Opus 5.5|269|182|96|74|92|49|16|778
Muse Wonder 1.0|314|392|103|65|66|66|167|1,173
Kimi K3.1 Pro|437|424|172|132|86|87|50|1,388
GLM-5.3|404|458|184|171|147|113|69|1,546
DeepSeek V4.1 Flash|443|493|228|164|138|146|63|1,675
Qwen3.8 Max|444|510|197|159|203|149|59|1,721
Total|3,439|3,137|1,273|1,064|933|853|827|11,526`);

const table8 = figure(8, `Model|Price ($/M tokens)|Input|Output|Cost ($)
|in|cached|out|(M)|(k)|attempt|per pass|benchmark
GPT-6.1 Sol|2|0.1|10|0.38|7|0.16|0.22|380
DeepSeek V4.1 Flash|0.3|0.006|1.2|3.98|269|0.38|1.43|881
GPT-6.2 Astra|8|0.4|40|0.23|5|0.47|0.57|1,079
Claude Opus 5.5|4|0.2|20|0.81|26|0.90|1.37|2,085
GPT-6 Astra|10|1|50|0.31|7|0.94|1.16|2,188
Kimi K3.1 Pro|2|0.2|10|2.85|33|1.04|2.64|2,404
Qwen3.8-Max|2|0.25|6|1.74|114|1.27|5.86|2,934
GLM-5.3|1.68|0.312|5.28|4.01|161|2.24|7.79|5,184
Gemini 4 Argon|4|0.2|20|5.60|78|4.76|6.85|11,018
Claude Fable 5.2|8|0.2|40|1.44|103|5.53|7.04|12,806
Muse Wonder|4|0.2|20|4.82|226|6.51|13.45|15,087
Gemini 4 Carbon|4|0.2|20|5.38|218|8.28|11.54|19,186`);

const table12 = figure(12, `Model|Model ID|Reasoning Effort
GPT-6 Astra|openai/gpt-6-astra|high
GPT-6.2 Astra|openai/gpt-6.2-astra|high
GPT-6.1 Sol|openai/gpt-6.1-sol|high
Claude Fable 5.2|anthropic/claude-fable-5-2|high
Gemini 4 Argon|gemini/gemini-4-argon|default
Gemini 4 Carbon|gemini/gemini-4-carbon|default
Claude Opus 5.5|anthropic/claude-opus-5-5|high
Muse Wonder|meta_ai/muse-wonder-1.0|high
Kimi K3.1 Pro|fireworks_ai/kimi-k3p1-pro|high
DeepSeek V4.1 Flash|fireworks_ai/deepseek-v4p1-flash|high
GLM-5.3|bedrock/global.zai.glm-5.3|high
Qwen3.8-Max|fireworks_ai/qwen3p8-max|high`);

test('FEAL joins failure counts and costs by model and keeps the two denominators separate', () => {
  const rows = fealRows(table8 + table3 + table4 + table12);
  assert.equal(rows.length, 12);
  assert.equal(rows.filter(row => row.score === 0).length, 3);
  assert.equal(rows.reduce((n, r) => n + r.metrics!.classifiedFailures, 0), 11526);
  assert.ok(rows.every(row => Object.keys(row.metrics!).length === 22 && row.cost === undefined));
  const gpt = rows.find(r => r.model === 'GPT-6 Astra')!;
  assert.equal(rows.filter(r => r.harness === 'Terminus 2').length, 10);
  assert.equal(rows.find(r => r.model === 'Claude Opus 5.5')!.harness, 'Terminus 2 + Claude Code');
  assert.equal(rows.find(r => r.model === 'GPT-6.1 Sol')!.harness, 'Terminus 2 + Codex');
  assert.equal(rows.filter(r => r.setting?.startsWith('default effort')).length, 2);
  assert.equal(gpt.score, 16.7);
  assert.equal(gpt.metrics!.instancePass, 79.7);
  assert.equal(gpt.metrics!.attemptCost, 0.94);
  const argon = rows.find(r => r.model === 'Gemini 4 Argon')!.metrics!;
  assert.deepEqual([argon.inputMillions, argon.attemptInputMillions, argon.benchmarkCost], [4.04, 5.6, 11018]);
  const muse = rows.find(r => r.model === 'Muse Wonder')!.metrics!;
  const qwen = rows.find(r => r.model === 'Qwen3.8-Max')!.metrics!;
  assert.deepEqual([muse.classifiedFailures, qwen.classifiedFailures], [1173, 1721]);
});

test('FEAL rejects missing, repeated or changed paper tables before returning any rows', () => {
  const html = table3 + table4 + table8 + table12;
  for (const table of [table3, table4, table8, table12]) {
    assert.throws(() => fealRows(html.replace(table, '')), /missing or duplicate/);
    assert.throws(() => fealRows(html + table), /missing or duplicate/);
  }
  for (const label of ['16.7', 'Report', '11,526', '1,079', 'cached', 'gemini/gemini-4-carbon']) {
    assert.throws(() => fealRows(html.replace(label, 'changed')), /review changes/);
  }
});
