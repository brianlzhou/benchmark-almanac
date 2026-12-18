import assert from 'node:assert/strict';
import test from 'node:test';
import { africanRows } from './leaderboards/african-llm-bench.ts';
import { algoEngRows } from './leaderboards/algoeng.ts';
import { apiWorldRows } from './leaderboards/api-world-bench.ts';
import { banyanSnapshot } from './leaderboards/banyan-qa-benchmark.ts';
import { columbusRows } from './leaderboards/columbusbench.ts';
import { falseLeadRows } from './leaderboards/falselead.ts';
import { frenchResult, frenchRows } from './leaderboards/fr-bench-pdf2md.ts';

function markdown(columns: string[], rows: string[][]) {
  return [columns, columns.map(() => '---'), ...rows].map(row => '| ' + row.join(' | ') + ' |').join('\n') + '\n\n';
}

test('Banyan keeps pilot totals and signed work changes separate from each model score', () => {
  const setups = ['Baseline (HTTP only)', 'Web search', 'Local OKF (grep)', 'Banyan (ARD)'];
  const work = ['Model', 'Tier', 'Runs per arm', 'Agent time', 'Tool calls', 'Total input tokens', 'Output tokens', 'Cost'];
  const labels = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'];
  const big = ['A', 'B', 'C'];
  const tier = (i: number) => i < 3 ? 'tiny' : 'medium';
  const compare = (name: string, t: string, n: string) => [name, t, n, '−25%', '+3%', '−30%', '−2%', '+10%'];
  const input = '50 of 50, 30 pilot questions and 20 grep-hard. cost and seconds per correct answer\n' +
    markdown(['Tier', ...setups], ['Tiny', 'Medium'].map(t => [t + ' (3 models)', ...setups.map(() => '105/150 · $0.20 · 30s')])) +
    markdown(['Model', 'Tier', ...setups], labels.map((m, i) => [m, tier(i), ...setups.map(() => '35/50')])) +
    'Negative means ARD used less compared with the local OKF catalog\n' +
    markdown(work, [...labels.map((m, i) => compare(m, tier(i), '50')), compare('All models', '', '300')]) +
    '## Big models on the 12 hardest questions\n' +
    markdown(['Model', ...setups.slice(1)], [...big.map(m => [m, ...setups.slice(1).map(() => '11/12 · $0.25 · 60s')]),
      ['All three', ...setups.slice(1).map(() => '33/36 · $0.22 · 59s')]]) +
    markdown(work, [...big.map(m => compare(m, 'big', '12')), compare('All models', '', '36')]);
  const read = (s: string) => banyanSnapshot(s, n => n.toLowerCase(), '2026-12-18');
  const { rows, tables } = read(input);
  assert.equal(rows.length, 24);
  assert.equal(rows[0].score, 35);
  const groups = tables['banyan-qa-benchmark'];
  assert.deepEqual(groups.map(t => t.rows.length), [8, 12, 7, 4]);
  assert.deepEqual(groups[1].rows.at(-1)?.values, [33, 0.22, 59]);
  assert.deepEqual(groups[2].rows[0].values, [50, -25, 3, -30, -2, 10]);
  assert.equal(groups[3].rows.at(-1)?.values[0], 36);
  for (const [a, b] of [['35/50', '11/12'], ['105/150', '106/150'], ['33/36', '30/36'],
    ['−25%', '25'], ['| 300 |', '| 36 |'], ['A | big', 'B | big'], ['50 | −25%', '12 | −25%']]) {
    assert.throws(() => read(input.replace(a, b)), /changed/);
  }
});

test('ColumbusBench preserves three decimals and checks all 42 attempts', () => {
  const header = 'Name,Balanced_pct,Columbus_pct,Pass_rate,Passed,Failed,Output_limit';
  const csv = [header, ...Array.from({ length: 18 }, (_, i) => 'Model ' + i + ',78.01,81.535,50,21,20,1')].join('\r\n');
  const rows = columbusRows(csv);
  assert.equal(rows[0].score, 81.535);
  assert.equal(rows[0].metrics?.outputLimit, 1);
  for (const bad of ['21,21,1', '20,21,1', '21,20,0']) assert.throws(() => columbusRows(csv.replace('21,20,1', bad)));
  assert.throws(() => columbusRows(csv.replace('Model 1,', 'Model 0,')));
  assert.throws(() => columbusRows(csv.replace('Balanced_pct,Columbus_pct', 'Columbus_pct,Balanced_pct')));
});

test('AlgoEng validates the published interval and keeps per-attempt cost separate', () => {
  const md = 'Results on 51 tasks, 153 attempts, three independent attempts, mean API cost per attempt\n' +
    markdown(['Model', 'Effort', 'Speedup [95% CI]', 'Pass', '≥2×', '≥10×', 'Mean', 'Every', 'USD'],
      Array.from({ length: 8 }, (_, i) => ['AI ' + i, 'high', '2.3× [1.2, 2.7]', '80%', '50%', '2%', '25', '20', '0.123']));
  const r = algoEngRows(md)[0];
  assert.deepEqual([r.score, r.low, r.high, r.trials, r.metrics?.costPerAttempt], [2.3, 1.2, 2.7, 3, 0.123]);
  assert.throws(() => algoEngRows(md.replace('1.2, 2.7', '2.5, 2.7')));
  assert.throws(() => algoEngRows(md.replace('50%', '90%')));
});

test('API World reads the published overall and guards against swapped episode columns', () => {
  const md = 'Results across all **1,064 episodes** (generated with `bench/dataset/*/*.prompt.refined.txt`) on a 0–100 scale (higher is better; best score per column in bold):\n' +
    markdown(['Rank', 'Model', 'SU', 'TC', 'PF', 'CR', 'PL', 'CC', 'CP', 'Overall'],
      Array.from({ length: 11 }, (_, i) => [String(i + 1), 'AI ' + i, '5', '7', '9', '20', '30', '35', '40', '25.33']));
  assert.equal(apiWorldRows(md)[0].score, 25.33);
  assert.throws(() => apiWorldRows(md.replace('SU | TC', 'TC | SU')));
  assert.throws(() => apiWorldRows(md.replace('1,064', '106')));
  assert.throws(() => apiWorldRows(md.replace('higher is better', 'lower is better')));
  assert.throws(() => apiWorldRows(md.replace('prompt.refined', 'prompt.original')));
  assert.throws(() => apiWorldRows(md.replace('| 2 | AI 1', '| 1 | AI 1')));
  assert.throws(() => apiWorldRows(md.replace('25.33', '19.33')));
});

test('FalseLead stops at the single-run section and keeps harness and effort', () => {
  const html = '<table><tr><th>Recall (avg@3)</th><th>Three-run recall</th><th>Precision</th></tr>' +
    Array.from({ length: 6 }, (_, i) => '<tr><td>' + i + '</td><td><span class="lb-name">AI ' + i +
      '</span><span class="lb-harness">Runner · high</span></td><td class="col-primary">80.1</td><td>70</td><td>90</td></tr>').join('') +
    '<tr><td>One run per task</td></tr></table>';
  const rows = falseLeadRows(html);
  assert.equal(rows.length, 6);
  assert.deepEqual([rows[0].harness, rows[0].setting, rows[0].score, rows[0].trials], ['Runner', 'high', 80.1, 3]);
  assert.throws(() => falseLeadRows(html.replace('One run per task', 'Unknown')));
  assert.throws(() => falseLeadRows(html.replace('Runner · high', 'Runner')));
});

test('French OCR accepts only the documented missing speed and a public result listing', async () => {
  const fields = ['baseline', 'forms', 'graphics', 'handwritten', 'long_table', 'multicolumn', 'tiny_text', 'All categories'];
  const raw = JSON.stringify({ config: { model_name: 'test/model', speed: 2 }, results: Object.fromEntries(fields.map(k => [k, { acc: 0.825 }])) });
  const path = 'results/test_model_results.json';
  const missing = raw.replace('"speed":2', '"speed":NaN');
  assert.equal(frenchResult(missing, path).metrics?.timePerPage, undefined);
  assert.equal(frenchResult(raw, path).metrics?.timePerPage, 2);
  assert.throws(() => frenchResult(raw.replace('0.825', 'NaN'), path));
  assert.throws(() => frenchResult(raw, 'results/model_results.json'));
  let requests = 0;
  await assert.rejects(frenchRows(async () => { requests++; return '{"gated":true}'; }), /manifest/);
  assert.equal(requests, 1);
});

test('African LLM Bench distinguishes a local run with no price and rejects missing language rows', () => {
  const lines = ['model,label,org,open_weights,thinking,rank,overall,overall_se,group,lang,score,se,cost_per_1k_answers_usd,no_answer_pct'];
  for (let i = 1; i <= 20; i++) {
    for (const group of ['all', 'knowledge', 'reasoning', 'understanding', 'translation', 'writing']) {
      for (const lang of ['all', 'yo', 'ig', 'ha', 'sw', 'pcm']) {
        if (lang === 'pcm' && ['knowledge', 'reasoning', 'translation'].includes(group)) continue;
        lines.push([i, 'AI ' + i, 'Org', 'True', 'False', i, 77, 1, group, lang, 77, 1, i === 1 ? 0 : 1.02, 0].join(','));
      }
    }
  }
  const read = (rows: string[]) => africanRows(rows.join('\n'));
  const scores = read(lines);
  assert.equal(scores.length, 20);
  assert.equal(scores[0].metrics?.costPerThousand, undefined);
  assert.equal(scores[1].metrics?.costPerThousand, 1.02);
  assert.throws(() => read(lines.slice(0, -1)));
  assert.throws(() => read([...lines, lines[1]]));
});
