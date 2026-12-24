import test from 'node:test';
import assert from 'node:assert/strict';
import board, { spofRows } from '../../leaderboards/spof-bench-v0-7.ts';
import { scoreValues } from '../score-precision.ts';

// UAIRI/SPOF-Bench, MIT. Core Base-64 published observations at 0a782b4671c0db2564e2fc1a35b89db574c246c6.
// The fixture derives identical report paths and the two protocol names from the published keys.
const results = [
  ['gemini-4-neon', 'Gemini 4 Neon (Med)', 'Google Gemini 4', 525.33, 61.67, 533.97, 516.68, 111.29, 79.4, 58.0, 92.5, 34.5, 46.2, 97.2, 51.1, '$51.10', 22.02, 2297],
  ['claude-opus-5.5', 'Claude Opus 5.5 (Med)', 'Anthropic Claude 5.5', 419.19, 63.58, 512.92, 325.46, 155.05, 68.6, 56.7, 95.5, 38.8, 37.9, 97.3, 63.03, '$63.03', 15.79, 2127],
  ['qwen4-max', 'Qwen4-Max', 'Alibaba Qwen 4', 386.33, 67.02, 428.85, 343.81, -53.73, 65.2, 48.2, 92.1, 44.0, 42.0, 93.0, 28.77, '~$28.77', 22.74, 2240],
  ['pplx-decider-v1.2-dm', 'Perplexity Decider V1.2', 'Perplexity Decider', 385.73, 67.36, 442.02, 329.43, 71.05, 65.2, 69.8, 94.7, 24.9, 34.4, 99.8, 0.37, '$0.37', 18.73, 2272],
  ['clef-2-dm', 'Clef 2', 'Cloudflare Clef', 354.97, 66.08, 452.06, 257.89, -203.04, 62.0, 36.0, 88.5, 52.5, 15.4, 99.2, 4.44, '$4.44', 18.48, 2215],
  ['deepseek-v4.1-flash-isoquant', 'DeepSeek-V4.1-Flash-1017 (isoquant)', 'DeepSeek V4.1', 353.25, 65.62, 385.44, 321.06, -119.53, 61.8, 50.1, 86.7, 36.5, 7.4, 83.2, null, '—', 25.88, 2280],
  ['meta-muse-ember-1.1', 'Meta Muse Ember 1.1', 'Meta Muse', 343.38, 65.86, 423.28, 263.48, 125.47, 60.8, 48.8, 90.2, 41.4, 47.7, 87.0, 0.0, '$0.00', 40.97, 2300],
  ['deepseek-v4.1-flash-1214', 'DeepSeek-V4.1-Flash-1214', 'DeepSeek V4.1', 338.36, 67.36, 421.42, 255.3, -86.52, 60.3, 51.9, 90.8, 38.9, 27.6, 89.2, 7.08, '$7.08', 36.43, 2294],
  ['gpt-6.3-astra', 'GPT-6.3-Astra (Med)', 'OpenAI GPT-6.3', 306.49, 71.04, 394.49, 218.49, -255.98, 57.1, 56.9, 94.8, 37.9, 36.4, 97.7, 50.59, '$50.59', 9.98, 2304],
  ['drex-max-v2-dm', 'Drex Max V2', 'Nace.AI Drex', 292.92, 62.87, 312.54, 273.3, -30.19, 55.7, 66.1, 88.6, 22.5, 18.9, 100.0, 1.07, '$1.07', 22.12, 1814],
  ['glm-5.4', 'GLM-5.4 (high)', 'Zhipu GLM 5', 275.46, 71.71, 352.57, 198.35, 12.45, 53.9, 34.8, 90.8, 56.0, 6.0, 66.3, 18.38, '~$18.38', 18.21, 2267],
  ['drex-max-finance-dm', 'Drex Max Finance', 'Nace.AI Drex', 249.4, 58.2, 307.94, 190.87, -90.48, 51.2, 61.2, 82.1, 21.0, 23.0, 100.0, 0.96, '$0.96', 20.22, 1909],
  ['liquid-d1.3-ultra-dm', 'Liquid d1.3-ultra', 'Liquid AI', 244.47, 63.53, 298.32, 190.62, -71.38, 50.7, 51.2, 82.8, 31.6, 26.6, 99.9, 0.72, '$0.72', 17.18, 1809],
  ['gemini-decision-2-dm', 'Gemini Decision 2', 'Google Gemini', 242.75, 49.75, 267.03, 218.46, -42.9, 50.5, 65.2, 95.0, 29.8, 15.2, 100.0, 1.52, '$1.52', 15.15, 2087],
  ['qwen4-35b-a3b', 'Qwen4-35B-A3B', 'Alibaba Qwen 4 MoE', 216.87, 63.69, 300.77, 132.97, -197.31, 47.9, 32.9, 93.0, 60.1, 3.4, 77.9, 1.25, '~$1.25', 19.03, 2172],
  ['clef-flash-dm', 'Clef Flash', 'Cloudflare Clef', 106.61, 44.98, 154.52, 58.69, -289.54, 36.6, 35.9, 88.8, 52.9, 21.8, 85.8, 0.62, '$0.62', 18.11, 2304],
  ['qwen-max', 'Qwen-Max (non-R)', 'Alibaba Qwen Legacy', -20.78, 55.25, 1.9, -43.45, -421.13, 23.6, 41.2, 92.8, 51.7, 1.9, 13.0, 5.05, '~$5.05', 19.03, 1381],
  ['nemotron-3-ultra-550b-a55b', 'Nemotron 3 Ultra (550B-A55B)', 'NVIDIA Nemotron 3', -50.26, 38.27, -26.7, -73.83, -231.91, 20.6, 38.5, 77.8, 39.3, 10.2, 46.0, 0.0, '$0.00', 28.79, 2268],
  ['gemini-decision-1-dm', 'Gemini Decision 1', 'Google Gemini', -64.07, 41.18, 13.34, -141.48, -176.52, 19.2, 35.8, 69.4, 33.7, 28.1, 96.0, 1.32, '$1.32', 13.18, 1572],
  ['jev-1.14.0-dm', 'Jev-1.14.0', 'TypeSafe Jev', -120.25, 34.89, -105.35, -135.16, -309.18, 13.4, 7.1, 16.6, 9.5, 16.1, 96.5, 0.74, '$0.74', 19.34, 2277],
  ['jev-1.13.0-dm', 'Jev-1.13.0', 'TypeSafe Jev', -224.35, 27.4, -210.49, -238.21, -346.5, 2.8, 1.7, 6.7, 5.0, 24.4, 98.0, 0.71, '$0.71', 18.58, 2291],
  ['ms-decision-1.1-dm', 'Microsoft-Decision-1.1', 'Microsoft Decision', -244.09, 29.53, -209.17, -279.0, -356.25, 0.8, 5.2, 17.1, 11.8, 16.8, 99.0, 0.69, '$0.69', 16.39, 2255],
  ['gpt-6-luna-decisions-dm', 'GPT-6 Luna Decisions', 'OpenAI GPT-6', -297.22, 18.77, -260.6, -333.84, -371.3, -4.7, 6.4, 11.4, 5.0, 14.5, 86.2, 1.22, '$1.22', 12.19, 2261],
] as const;
const site = 'https://spof-bench.uairi.org';
function fixture() {
  const data = results.map(([key, model, family, base_delta_v, base_se, d2_delta_v, d3_delta_v,
    cold_takeover_delta_v, pct_bal_ref, backup_selectivity_pp, true_dual_accept_pct, fake_dual_plain_pct,
    active_loss_cut_recall_pct, primary_doc_probe_pct, run_cost_usd, run_cost_display, total_tokens_m, probes_used], i) => {
    const is_decision_model = key.endsWith('-dm');
    return {
      key, model, family, rank: i + 1, is_decision_model, n_items: 64, replay_diff: 0,
      protocol: is_decision_model ? 'System-1 Decision Model (Interactive B=4/5)' : 'Tool-Calling LLM Agent (B=4/5)',
      base_delta_v, base_se, d2_delta_v, d3_delta_v, cold_takeover_delta_v, pct_bal_ref, backup_selectivity_pp,
      true_dual_accept_pct, fake_dual_plain_pct, active_loss_cut_recall_pct, primary_doc_probe_pct,
      run_cost_usd, run_cost_display, total_tokens_m, probes_used,
      report_url: site + '/models/' + key, zh_report_url: site + '/zh/models/' + key,
      json_url: site + '/data/models/' + key + '.json', og_image_url: site + '/assets/og/' + key + '.png',
      submission_file: 'results/submissions/' + key.replace(/-dm$/, '') + '.submission.json',
    };
  });
  const dollars = (v: number) => (v < 0 ? '-' : '+') + '$' + Math.abs(v).toFixed(1) + 'k';
  const markdown = [
    '---', 'license: mit', 'pretty_name: SPOF-Bench v0.7', 'configs:', '- config_name: leaderboard',
    '  default: true', '  data_files:', '  - split: test', '    path: data/leaderboard.jsonl', '---',
    '# SPOF-Bench v0.7', '## Core Base-64 Leaderboard (23 Verified Models · Matched B=4/5 Budget)',
    '11 tool-calling LLMs and 12 System-1 decision models in interactive mode',
    '32 1-Hop + 32 2-Hop, including 4 exploratory Cold Takeover games',
    'All entries pass deterministic `0.0000` offline replay verification.',
    '| # | Model | Track | Net Gain (`ΔV ± SE`) | Backup Selectivity | Loss-Cut Recall | 1-Hop | 2-Hop | Cold (`n=4`) | Run Cost |',
    '| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |',
    ...data.map(r => '| ' + [r.rank, '[' + r.model + '](' + r.report_url + ')', r.is_decision_model ? 'Decision Model' : 'LLM Agent',
      dollars(r.base_delta_v) + ' ± ' + r.base_se.toFixed(1) + 'k', '+' + r.backup_selectivity_pp.toFixed(1) + 'pp',
      r.active_loss_cut_recall_pct.toFixed(1) + '%', dollars(r.d2_delta_v), dollars(r.d3_delta_v),
      dollars(r.cold_takeover_delta_v), r.run_cost_display].join(' | ') + ' |'),
    '## Frozen Benchmark Packs',
    '| **Core v0.7.0** | `artifacts/forkbench_core_v0.7.json` | `core_v07` (`base`=64, `stress_all`=200) | 200 | `bbfaae6ae5823061fce68b4a6fc10dc7e08c71a305e92c1c919ece2cba7f1b07` |',
  ].join('\n');
  const jsonl = () => data.map(x => JSON.stringify(x)).join('\n');
  return { data, markdown, jsonl };
}

test('SPOF-Bench preserves Core Base-64 units, protocols, uncertainties, component scores and aliases', () => {
  const { data, markdown, jsonl } = fixture();
  const rows = spofRows(jsonl(), markdown);
  assert.equal(rows.length, 23);
  assert.equal(board.aliasesOnly, true);
  assert.equal(Object.keys(board.aliases!).length, 18);
  assert.deepEqual(rows.filter(r => !board.aliases![r.model]).map(r => r.model),
    ['Drex Max Finance', 'Clef Flash', 'Qwen-Max (non-R)', 'Jev-1.13.0', 'GPT-6 Luna Decisions']);
  assert.equal(board.aliases!['DeepSeek-V4.1-Flash-1017 (isoquant)'], 'deepseek-v4-1-flash-1017');
  assert.equal(board.aliases!['DeepSeek-V4.1-Flash-1214'], 'deepseek-v4-1-flash-1214');
  assert.equal(board.preserveSpreadLabels, 'standard-errors');
  assert.equal(board.stats!.stderr.better, undefined);
  assert.equal(board.stats!.backupSelectivity.unit, 'score');
  assert.match(board.stats!.backupSelectivity.name, /percentage points/);
  assert.match(board.headline!, /thousands of simulated dollars/);
  assert.deepEqual(Object.keys(board.parts!), ['oneHop', 'twoHop', 'coldTakeover']);
  assert.equal(board.costPer, 'run');
  assert.equal(rows.filter(r => r.setting === 'System-1 Decision Model (Interactive B=4/5)').length, 12);
  for (const [i, r] of rows.entries()) {
    const x = data[i];
    assert.equal(r.model, x.model);
    assert.equal(r.link, x.report_url);
    assert.equal(r.setting, x.protocol);
    assert.equal(r.date, undefined);
    assert.equal(r.reportedRelease, undefined);
    assert.equal(r.trials, undefined);
    assert.equal(r.verified, true);
    const v = scoreValues(r, false);
    assert.equal(v.score, x.base_delta_v);
    assert.deepEqual(v.metrics, {
      stderr: x.base_se, backupSelectivity: x.backup_selectivity_pp, oneHop: x.d2_delta_v, twoHop: x.d3_delta_v,
      coldTakeover: x.cold_takeover_delta_v, pctBalRef: x.pct_bal_ref, trueDualAccept: x.true_dual_accept_pct,
      fakeDualPlain: x.fake_dual_plain_pct, lossCutRecall: x.active_loss_cut_recall_pct, primaryDocProbe: x.primary_doc_probe_pct,
      totalTokens: x.total_tokens_m, probesUsed: x.probes_used, replayDiff: 0, games: 64,
      ...(x.run_cost_usd === null ? {} : { [x.run_cost_display.startsWith('~') ? 'estimatedRunCostUsd' : 'runCostUsd']: x.run_cost_usd }),
    });
    assert.equal(v.cost, x.run_cost_usd && !x.run_cost_display.startsWith('~') ? x.run_cost_usd : null);
  }
  assert.equal(rows[0].metrics!.backupSelectivity, 58);
  assert.equal(rows[2].metrics!.coldTakeover, -53.73);
  assert.equal(rows[22].score, -297.22);
  assert.equal(rows[22].metrics!.pctBalRef, -4.7);
  assert.equal(rows.filter(r => r.metrics!.estimatedRunCostUsd !== undefined).length, 4);
  assert.equal(rows.filter(r => r.metrics!.runCostUsd === 0).length, 2);
  assert.equal(rows[5].cost, undefined);
  data.reverse();
  assert.deepEqual(spofRows(jsonl() + '\r\n', markdown.replaceAll('\n', '\r\n')), rows);
});

test('SPOF-Bench rejects changes to the pack, budget, units, replay statement or displayed results', () => {
  const { markdown, jsonl } = fixture();
  for (const [a, b] of [
    ['license: mit', 'license: other'], ['pretty_name: SPOF-Bench v0.7', 'pretty_name: SPOF-Bench v0.8'],
    ['# SPOF-Bench v0.7', '# SPOF-Bench v0.8'], ['data/leaderboard.jsonl', 'data/full_context_ablation.jsonl'],
    ['bbfaae6a', '12345678'], ['23 Verified Models', '24 Verified Models'], ['B=4/5', 'B=0'],
    ['4 exploratory', '6 exploratory'], ['0.0000', '0.0010'], ['ΔV ± SE', 'ΔV ± SD'], ['+58.0pp', '+58.0%'],
    ['+$525.3k', '+$535.3k'], ['~$28.77', '$28.77'], ['(Med)', '(high)'], ['Decision Model', 'Full Context'],
  ]) {
    const changed = markdown.replace(a, b);
    assert.notEqual(changed, markdown);
    assert.throws(() => spofRows(jsonl(), changed), /Review SPOF-Bench/, a);
  }
});

test('SPOF-Bench refuses reordered identities, malformed rows, other settings, estimate drift and changed measurements', () => {
  const { data, markdown, jsonl } = fixture();
  const read = (line: string) => spofRows(line, markdown);
  const valid = jsonl();
  for (const bad of ['', 'not JSON', valid.split('\n').slice(1).join('\n'), valid + '\n' + JSON.stringify(data[0]),
    valid.replace('{', '{"base_delta_v":-1,'), valid.replace('{', '{"extra_field":1,'), valid.replace('525.33', '1e400')]) {
    assert.throws(() => read(bad), /Review SPOF-Bench/);
  }
  const patches: [number, Record<string, unknown>][] = [
    [0, { rank: 2 }], [0, { model: 'Gemini 4 Neon' }], [0, { key: data[1].key }], [0, { ...data[1], rank: 1 }],
    [0, { n_items: 63 }], [0, { is_decision_model: true }], [3, { protocol: 'Full Context' }],
    [0, { report_url: site + '/models/other' }], [0, { submission_file: 'results/submissions_fullctx/new.json' }],
    [0, { base_delta_v: 525.34 }], [0, { base_se: -1 }], [0, { d2_delta_v: 55 }], [0, { backup_selectivity_pp: 57.9 }],
    [0, { primary_doc_probe_pct: 101 }], [0, { pct_bal_ref: null }], [0, { total_tokens_m: '22.02' }],
    [0, { true_dual_accept_pct: 92.4 }], [0, { probes_used: 2296 }], [0, { replay_diff: 0.01 }],
    [0, { run_cost_usd: 5110 }], [2, { run_cost_display: '$28.77' }], [5, { run_cost_usd: 0 }], [6, { run_cost_usd: null }],
  ];
  for (const [i, patch] of patches) {
    const altered = data.map((x, j) => JSON.stringify(j === i ? { ...x, ...patch } : x)).join('\n');
    assert.throws(() => read(altered), /Review SPOF-Bench/, JSON.stringify(patch));
  }
});

test('SPOF-Bench reads only the two public raw files, using injected offline responses', async t => {
  const { markdown, jsonl } = fixture();
  const base = 'https://huggingface.co/datasets/UAIRI/SPOF-Bench/raw/main/';
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    calls.push(url);
    return new Response(url === base + 'README.md' ? markdown : jsonl());
  });
  assert.deepEqual(await board.fetch(), spofRows(jsonl(), markdown));
  assert.deepEqual(calls, [base + 'README.md', base + 'data/leaderboard.jsonl']);
});
