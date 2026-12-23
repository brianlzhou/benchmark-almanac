import assert from 'node:assert/strict';
import test from 'node:test';
import { embodiedAnalysis, ratings, readPhysicalAgent } from './embodied-analysis.ts';

const physical = ['Claude Opus 5.6', 'GPT-6.3 Astra', 'GPT 6 Astra', 'Claude Fable 5.2', 'Gemini 4 Argon', 'Claude Opus 5.5',
  'Claude Opus 5', 'Gemini Helium', 'Claude Fable 5.1', 'DeepSeek V4.1 Flash 1214', 'Muse Wonder', 'Muse Ember 1.1',
  'GPT 6 Sol', 'MiniMax M3.1 Flash', 'GPT-6.2 Astra', 'GPT-6.2 Sol', 'Gemini 4 Neon', 'GLM-5.4'];
const world = ['Seedance 2', 'Seedance 2.5', 'MiniMax H3', 'Wan 2.7', 'FLUX 3', 'Kling v3 Pro', 'Wan 3', 'Gemini Omni Flash',
  'Grok Imagine 1.5', 'Grok Imagine', 'Vidu Q3', 'Cosmos 3 Super', 'Veo 3.1', 'LTX 2.5 Pro'];

function chart(action: boolean) {
  const names = action ? physical : world;
  const title = action ? 'Physical Agent' : 'World Model';
  const series = names.map(name => '{name:"' + name + '",elo:1234.6}').join(',\n');
  const cells = names.map(n => '<div class="hero-column"><span class="num">1235</span>' +
    '<span class="hero-model-name">' + n + '</span></div>');
  return '<script>const CURRENT_' + (action ? 'ACTION' : 'WORLD') + '_MODELS=[' + series + '];</script>' +
    '<div aria-label="' + title + ' model scores" style="--model-count:' + names.length + '">' +
    cells.reverse().join('') + '</div>Elo Average';
}

// Synthetic values differ from the main chart. The publisher expresses some averages as fractional tokens.
function fixture() {
  const old = ['website_name,model_id,elo_fit11,usd_per_task,usd_per_task_low,usd_per_task_high,input_tokens_per_task,output_tokens_per_task,model_calls_per_task,basis,confidence'];
  const recent = ['\uFEFFmodel,elo_score,elo_fit_id,elo_ci_low,elo_ci_high,cost_per_task_usd,output_tokens_per_task,tasks_recorded,tasks_scheduled,reasoning_effort_requested'];
  const models = physical.map((name, i) => {
    const entry = { name, elo: 1234.3, cost: 1.234, tokens: 1234.5 };
    if (i >= 14) {
      recent.push(name + ',1234.3,15,1200,1280,1.234,1234.5,10,10,medium');
      return { ...entry, elo_fit_id: 15, elo_ci_low: 1200, elo_ci_high: 1280, tasks_recorded: 10, tasks_scheduled: 10, reasoning_effort_requested: 'medium' };
    }
    if (i < 5) return { ...entry, source: 'assets/data/model_metrics_2026-12-22.csv', basis: 'owner-supplied' };
    const id = name === 'GPT 6 Sol' ? 'gpt-5-6-sol' : 'example-' + i;
    old.push(name + ',' + id + ',1234.3,1.234,1,2,30,1234.5,7,measured on RD10,high');
    return { ...entry, model_id: id, cost_low: 1, cost_high: 2, input_tokens: 30, model_calls: 7, basis: 'measured on RD10', confidence: 'high' };
  });
  for (let i = 0; i < 10; i++) old.push('Extra ' + i + ',extra-' + i + ',1035,1,0.8,1.1,30,1000,5,measured on RD10,high');
  old.push('π0.5,pi0-5,930,0,,,,,,"local VLA, no API cost",n/a (GPU time only)');
  const payload = { models, status: 'owner-supplied-draft', source: 'assets/data/cost_per_task_2026-11-20.csv', supplemental_source: 'assets/data/model_metrics_2026-12-04.csv' };
  const table = (field: string, value: string) => '<table><tr><th>Model</th><th>Capability Index (Elo)</th><th>' + field + '</th></tr>' +
    physical.map(n => '<tr><td>' + n + '</td><td>1,234</td><td>' + value + '</td></tr>').join('') + '</table>';
  const html = chart(true) + chart(false) + '<script type="application/json" id="efficiency-data">' + JSON.stringify(payload) + '</script>' +
    table('Cost per task (USD)', '$1.23') + table('Output tokens per task', '1,234.5');
  return { html, old: old.join('\n'), recent: recent.join('\n') };
}

const data = fixture();
const read = ({ html, old, recent } = data) => readPhysicalAgent(html, old, recent, name =>
  name === 'GPT 6 Sol' ? 'gpt-5-6-sol' : undefined, '2026-12-22');

test('Embodied Analysis keeps both chart panels, the three study editions and their separate precision', () => {
  const { rows, tables } = read();
  const studies = tables['embodied-analysis-physical-agent'];
  assert.equal(rows.length, 18);
  assert.equal(rows[0].score, 1234.6);
  assert.deepEqual(rows[0].metrics, { apiCost: 1.234, outputTokens: 1234.5, efficiencyElo: 1234.3 });
  assert.deepEqual(studies.map(t => t.rows.length), [18, 4, 20]);
  assert.deepEqual(studies[1].rows[0].values, [1234.3, 1200, 1280, 1.234, 1234.5, 10, 10]);
  assert.deepEqual(studies[2].rows.at(-1)!.values, [930, 0, null, null, null, null, null]);
  assert.equal(studies[2].rows.find(r => r.label === 'GPT 6 Sol')!.model, 'gpt-5-6-sol');
  assert.equal(embodiedAnalysis('action').aliases!['GPT 6 Sol'], 'gpt-5-6-sol');
  const videos = ratings(data.html, 'world');
  assert.equal(videos.length, 14);
  assert(videos.some(row => row.model === 'Veo 3.1 (edition unspecified)'));
});

test('Embodied Analysis requires visible scores to match a literal, complete chart', () => {
  for (const [from, to] of [['1234.6', '999'], ['1235', '1234'], ['Claude Opus 5.6', 'GPT-6.3 Astra'],
    ['--model-count:18', '--model-count:17'], ['Elo Average', 'Precision'], ['elo:1234.6', 'elo:compute()'],
    ['},\n{', '}\n{'], ['},\n{', '},,\n{'], ['hero-model-name', 'other']]) {
    const html = data.html.replace(from, to);
    assert.notEqual(html, data.html);
    assert.throws(() => ratings(html, 'action'), /Embodied Analysis/, from);
  }
  assert.throws(() => ratings(data.html.replaceAll('Veo 3.1', 'Veo 3.1 Audio'), 'world'), /World Model coverage/);
});

test('Embodied Analysis rejects changes to identity, source editions, units, precision or task coverage', () => {
  const changes: [keyof typeof data, string, string][] = [
    ['html', 'gpt-5-6-sol', 'gpt-6-sol'], ['old', 'example-5', 'new-model'], ['old', ',high', ',low'],
    ['html', 'Cost per task (USD)', 'Total cost'], ['html', '$1.23', '$1.25'], ['html', '1,234.5', '1,234'],
    ['html', '"elo":1234.3', '"elo":1233.3'], ['html', 'owner-supplied-draft', 'final'],
    ['html', 'assets/data/model_metrics_2026-12-22.csv', 'assets/data/other.csv'],
    ['old', '1.234,1,2', '1.234,2,3'], ['recent', ',15,', ',16,'], ['recent', '1200', '1240'],
    ['recent', '10,10', '9,10'], ['recent', 'medium', 'low'], ['recent', '1234.5', '1234'],
  ];
  for (const [field, before, after] of changes) {
    const value = data[field].replace(before, after);
    assert.notEqual(value, data[field], before);
    assert.throws(() => read({ ...data, [field]: value }), /Embodied Analysis/, before);
  }
});
