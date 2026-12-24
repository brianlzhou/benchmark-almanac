import test from 'node:test';
import assert from 'node:assert/strict';
import board, { artvsRows } from '../../leaderboards/artvs.ts';
import { scoreValues } from '../score-precision.ts';

function fixture() {
  const names = [...Object.keys(board.aliases!), 'DeepSeek-Coder-V2-Lite', 'Granite 8B Code Instruct'];
  const groups = {
    classification: ['invoice.classification', 'email.primary_classification', 'support_ticket.category_classification'],
    extraction: ['invoice.field_extraction'],
    spreadsheet: ['spreadsheet.single_value_lookup', 'spreadsheet.top_category_aggregation', 'business.spreadsheet_operations'],
    toolcall: ['toolcall.single', 'toolcall.distractor'],
    robustness: ['business.document_robustness', 'business.evidence_sufficiency', 'business.robustness_confidence'],
  };
  const families = Object.fromEntries(Object.entries(groups).map(([k, task_types]) =>
    [k, { label: (board.parts![k] as { name: string }).name, task_types }]));
  const published = '2026-09-29', corpus_fingerprint = 'f8636eff133b0699';
  const models = names.map((name, i) => {
    const api = name.startsWith('Claude');
    return {
      rank: i + 1, name, maker: api ? 'Anthropic' : 'Example', weights: api ? 'api' : 'open', size: 'Example',
      quant: 'Access ' + i, runs_on: 'Example', n: 216, infra_excluded: 0, passed: 120, rate: 120 / 216,
      ci_low: 0.48989, ci_high: 0.62023, failures: { wrong_answer: 90, malformed: 4, truncated: 0, context_overflow: 0, timeout: 2, refused: 0 },
      format_rate: 0.75, format_ok: 150, format_checked: 200, median_latency_s: 2.654321,
      cost_basis: api ? 'list_price_estimate' : 'local', cost_per_success_usd: api ? 0.02468911 : null,
      families: Object.fromEntries(Object.keys(groups).map(k => [k, 10 / 18])), difficulty: { 1: 1, 5: 0.5, 9: 1 / 6 },
    };
  });
  const doc = { families, published, corpus_fingerprint, models, license: 'CC-BY-4.0' };
  const totals = models.map(m => ({
    rank: m.rank, model: m.name, maker: m.maker, weights: m.weights, size: m.size, quantization_or_access: m.quant,
    runs_on: m.runs_on, infra_excluded: 0, tasks_scored: 216, passed: 120, pass_rate: '0.5556', ci95_low: '0.4899', ci95_high: '0.6202',
    ...Object.fromEntries(Object.keys(groups).map(k => ['family_' + k, '0.5556'])),
    difficulty_1: '1.0000', difficulty_5: '0.5000', difficulty_9: '0.1667', ...m.failures,
    format_adherence: '0.7500', format_replies_checked: 200, median_latency_s: '2.65',
    mean_tokens_in: m.name.startsWith('NemoChonk-Nano ') ? 0 : 1212, mean_tokens_out: 250,
    cost_basis: m.cost_basis, cost_per_verified_success_usd: m.weights === 'api' ? '0.024689' : '', published, corpus_fingerprint,
  })).reverse();
  const tasks = names.flatMap(model => Object.values(groups).flat().map(task_type =>
    ({ model, task_type, tasks_scored: 18, passed: 10, pass_rate: '0.5556' }))).reverse();
  const header = ['Model', 'Weights / access', 'Context window', 'Output budget (tokens)', 'Temperature', 'Reasoning', 'Notes'];
  const settings = models.map(m => [m.name, m.quant, '32K', '2,048', '0.0', 'off', '']);
  const csv = (rows: object[]) => [Object.keys(rows[0]), ...rows.map(r => Object.values(r))]
    .map(r => r.map(v => '"' + v + '"').join(',')).join('\n');
  const read = () => artvsRows(JSON.stringify(doc), csv(totals), csv(tasks),
    '<table>' + [header, ...settings].map(r => '<tr><td>' + r.join('</td><td>') + '</td></tr>').join('') + '</table>');
  return { doc, totals, tasks, settings, read };
}

test('ARTVS joins by full name and keeps units, intervals, estimates and distinct settings', () => {
  const rows = fixture().read();
  assert.equal(rows.length, 29);
  assert.equal(board.aliasesOnly, true);
  assert.equal(board.aliases!['DeepSeek-Coder-V2-Lite'], undefined);
  assert.equal(board.aliases!['Granite 8B Code Instruct'], undefined);
  const qwen = rows.filter(r => board.aliases![r.model] === 'qwen-3-8-27b');
  assert.equal(new Set(qwen.map(r => r.setting)).size, 3);
  assert.equal(rows.find(r => r.model.startsWith('NemoChonk-Nano '))!.metrics!.inputTokens, undefined);
  assert.equal(qwen[0].metrics!.costPerSuccess, undefined);
  const row = rows.find(r => r.model === 'Claude Opus 5.5')!;
  const { score, cost, metrics } = scoreValues(row, false);
  assert.equal(score, 120 / 216 * 100);
  assert.equal(row.low, 0.48989 * 100);
  assert.equal(row.high, 0.62023 * 100);
  assert.equal(cost, null);
  assert.equal(metrics.costPerSuccess, 0.02468911);
  assert.equal(metrics.latency, 2.654321);
  assert.equal(metrics.inputTokens, 1212);
  assert.equal(row.tokens, 250);
  assert.equal(metrics['invoice.classification'], 55.56);
  assert.equal(metrics.checked, 200);
  assert.equal(metrics.format, 75);
  assert.equal(metrics.level9, 1 / 6 * 100);
  assert.equal(Object.keys(board.parts!).length, 20);
});
test('ARTVS rejects mismatched fingerprints, rosters, counts, settings, costs and missing cells', () => {
  const changes: ((d: ReturnType<typeof fixture>) => void)[] = [
    d => d.doc.corpus_fingerprint = 'other', d => d.doc.models.pop(), d => d.doc.models[0].rate = 0.5,
    d => d.totals[0].median_latency_s = '', d => d.totals[0].mean_tokens_in = 0,
    d => d.doc.models[0].format_checked = 201, d => d.doc.models[0].ci_high = 0.2,
    d => d.doc.models[0].failures.refused = 1, d => d.doc.models[0].cost_per_success_usd = null,
    d => d.tasks.pop(), d => d.tasks[1] = d.tasks[0], d => d.tasks[2].passed++,
    d => d.settings[0][1] = 'different weights', d => d.settings[1][5] = '',
  ];
  for (const change of changes) {
    const data = fixture();
    change(data);
    assert.throws(data.read, /Review ARTVS/);
  }
});
