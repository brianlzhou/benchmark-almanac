// ARTVS publishes the same run as full-precision JSON, a compact CSV with
// token means, and a CSV with 12 scores per model. Join on the full label.
import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { preservePublishedResults } from '../lib/boards/preserve-published-results.ts';
import { tables } from '../lib/html.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const url = 'https://artvs.ai/results/';
const feeds = ['results.json', 'artvs-results-2026-09.csv', 'artvs-results-2026-09-task-types.csv', 'methodology'];
// The two NemoChonk runs use the same weights. The three Qwen3.8 builds
// and two Gemma modes must likewise remain separate under a single ID.
const aliases: Record<string, string> = {
  'Claude Opus 5.5': 'claude-opus-5-5',
  'Claude Fable 5.1': 'claude-fable-5-1',
  'Claude Sonnet 5.5': 'claude-sonnet-5-5',
  'DeepSeek V4.1 Flash': 'deepseek-v4-1-flash',
  'DeepSeek V4 Pro (0813)': 'deepseek-v4-pro-0813',
  'Qwen4 35B-A3B': 'qwen4-35b-a3b',
  'Claude Haiku 5.5': 'claude-haiku-5-5',
  'Inkling 2 Mini': 'inkling-2-mini',
  'NemoChonk-Nano 95B-A7B': 'mistral-5-nano',
  'gpt-oss-20b': 'gpt-oss-20b',
  'Muse-Glimmer-30B': 'muse-glimmer',
  'Qwen3.8 27B (3-bit IQ3_XXS)': 'qwen-3-8-27b',
  'Gemma 4 26B-A4B (thinking)': 'gemma-4-26b-a4b',
  'Qwen3.8 27B': 'qwen-3-8-27b',
  'NemoChonk-Nano 95B-A7B (no thinking)': 'mistral-5-nano',
  'Gemma 4 12B': 'gemma-4-12b-it',
  'Qwen3.8 27B (3-bit IQ3_S)': 'qwen-3-8-27b',
  'Gemma 4 26B-A4B': 'gemma-4-26b-a4b',
  'Gemma 4 E4B': 'gemma-4-e4b-it',
  'Devstral Small 2 24B': 'devstral-small-2',
  'Nemotron 3.5 Bolt E4B': 'nemotron-3-5-bolt-e4b',
  'Phi-4': 'phi-4',
  'Qwen3-Coder 30B-A3B': 'qwen3-coder-30b-a3b-instruct',
  'Mistral Small 3.2 24B': 'mistral-small-3-2',
  'Qwen2.5-Coder 7B': 'qwen2-5-coder-7b',
  'Qwen3 30B-A3B': 'qwen3-30b-a3b',
  'Qwen3 8B': 'qwen3-8b',
};
// DeepSeek-Coder-V2-Lite does not identify the base or instruct checkpoint.
// Granite 8B Code Instruct has no matching catalog entry.
const reviewed = [...Object.keys(aliases), 'DeepSeek-Coder-V2-Lite', 'Granite 8B Code Instruct'];
const families: Record<string, [string, string[]]> = {
  classification: ['Document classification', ['invoice.classification', 'email.primary_classification', 'support_ticket.category_classification']],
  extraction: ['Invoice total', ['invoice.field_extraction']],
  spreadsheet: ['Spreadsheet reasoning', ['spreadsheet.single_value_lookup', 'spreadsheet.top_category_aggregation', 'business.spreadsheet_operations']],
  toolcall: ['Tool calling', ['toolcall.single', 'toolcall.distractor']],
  robustness: ['Robustness and evidence', ['business.document_robustness', 'business.evidence_sufficiency', 'business.robustness_confidence']],
};
const difficulty = ['1', '5', '9'];
const failures: Record<string, string> = {
  wrong_answer: 'Wrong answer', malformed: 'Malformed output', truncated: 'Ran out of output budget',
  context_overflow: 'Input exceeded context', timeout: 'Timed out', refused: 'Blocked by safety filter',
};
const parts: Record<string, BoardPart> = {};
for (const [key, [name, types]] of Object.entries(families)) {
  parts[key] = { name, group: 'Task family' };
  for (const t of types) parts[t] = { name: t, group: 'Task type', note: 'The board reports the pass rate for 18 tasks.' };
}
for (const d of difficulty) parts['level' + d] = { name: 'Level ' + d, group: 'Difficulty' };
const stats: Record<string, BoardStat> = {
  passed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
  scored: { name: 'Tasks scored', unit: 'count' },
  format: { name: 'Format adherence', unit: '%', better: 'higher' },
  ok: { name: 'Replies that followed the format', unit: 'count' },
  checked: { name: 'Replies checked for format', unit: 'count' },
  latency: { name: 'Median latency', unit: 'seconds', better: 'lower' },
  inputTokens: { name: 'Mean input tokens per task', unit: 'tokens', better: 'lower' },
  costPerSuccess: { name: 'Cost per verified success', unit: 'usd', better: 'lower',
    note: 'ARTVS estimates Claude costs from list prices and adds an estimate for truncated calls to recorded DeepSeek costs.' },
};
for (const [key, name] of Object.entries(failures)) stats[key] = { name, unit: 'count', better: 'lower' };

type Model = {
  name: string; rank: number; maker: string; weights: string; quant: string; runs_on: string; size: string;
  n: number; passed: number; infra_excluded: number; rate: number; ci_low: number; ci_high: number;
  failures: Record<string, number>; families: Record<string, number>; difficulty: Record<string, number>;
  format_ok: number; format_checked: number; format_rate: number; median_latency_s: number;
  cost_basis: string; cost_per_success_usd: number | null;
};
function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review ARTVS ' + field);
}
const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
const rate = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1;
const agrees = (v: string, n: number, digits = 4) =>
  /^\d+(?:\.\d+)?$/.test(v) && Math.abs(Number(v) - n) <= 0.5 * 10 ** -digits + 1e-12;
const keys = (obj: object, names: string[]) =>
  obj && Object.keys(obj).length === names.length && names.every(name => Object.hasOwn(obj, name));
const methodHeader = ['Model', 'Weights / access', 'Context window', 'Output budget (tokens)', 'Temperature', 'Reasoning', 'Notes'];

export function artvsRows(json: string, summary: string, detail: string, html: string): LeaderboardRow[] {
  const doc = JSON.parse(json);
  const models: Model[] = doc?.models;
  check(Array.isArray(models) && doc.license === 'CC-BY-4.0' && doc.published === '2026-09-29' &&
    doc.corpus_fingerprint === 'f8636eff133b0699' && keys(doc.families, Object.keys(families)), 'edition');
  for (const [key, [name, types]] of Object.entries(families)) {
    const f = doc.families[key];
    check(f?.label === name && Array.isArray(f.task_types) && f.task_types.length === types.length &&
      types.every(t => f.task_types.includes(t)), key);
  }
  const csv = parseCsv(summary);
  const tasks = parseCsv(detail);
  const [methods, ...extra] = tables(html);
  check(!extra.length && methods?.length === models.length + 1 && methods[0].length === methodHeader.length &&
    methods[0].every((c, i) => c.text === methodHeader[i]), 'method table');
  const settings = new Map(methods.slice(1).map(row => [row[0].text, row.map(c => c.text)]));
  const totals = new Map(csv.map(r => [r.model, r]));
  const names = new Set(models.map(m => m.name));
  check(reviewed.every(name => names.has(name)) && names.size === models.length && csv.length === names.size &&
    tasks.length === names.size * 12, 'coverage');
  return models.map((m, index) => {
    const name = m.name;
    const s = totals.get(name);
    const run = settings.get(name);
    check(typeof name === 'string' && name.trim() && name === name.trim() && run?.length === 7 && run[1] === m.quant &&
      run.slice(1, 6).every(Boolean), 'settings for ' + name);
    check(s && s.published === doc.published && s.corpus_fingerprint === doc.corpus_fingerprint &&
      s.rank === String(m.rank) && m.rank === index + 1 && s.maker === m.maker && s.weights === m.weights &&
      s.size === m.size && s.quantization_or_access === m.quant && s.runs_on === m.runs_on &&
      s.infra_excluded === '0' && m.infra_excluded === 0, 'configuration for ' + name);
    check(m.n === 216 && s.tasks_scored === '216' && count(m.passed) && s.passed === String(m.passed) &&
      rate(m.rate) && m.rate === m.passed / m.n && agrees(s.pass_rate, m.rate) &&
      rate(m.ci_low) && rate(m.ci_high) && m.ci_low <= m.rate && m.rate <= m.ci_high && m.ci_low < m.ci_high &&
      agrees(s.ci95_low, m.ci_low) && agrees(s.ci95_high, m.ci_high), 'headline for ' + name);
    check(keys(m.failures, Object.keys(failures)) && Object.entries(m.failures).every(([k, n]) => count(n) && s[k] === String(n)) &&
      Object.values(m.failures).reduce((a, b) => a + b, m.passed) === m.n, 'failures for ' + name);
    check(count(m.format_ok) && count(m.format_checked) && m.format_checked <= m.n && rate(m.format_rate) &&
      m.format_rate === m.format_ok / m.format_checked && s.format_replies_checked === String(m.format_checked) &&
      agrees(s.format_adherence, m.format_rate), 'format for ' + name);
    check(m.median_latency_s > 0 && agrees(s.median_latency_s, m.median_latency_s, 2) &&
      /^\d+$/.test(s.mean_tokens_in) && /^\d+$/.test(s.mean_tokens_out) &&
      count(+s.mean_tokens_in) && count(+s.mean_tokens_out) && +s.mean_tokens_out > 0, 'usage for ' + name);
    const metrics: Record<string, number> = {
      passed: m.passed, scored: m.n, format: m.format_rate * 100, ok: m.format_ok, checked: m.format_checked,
      latency: m.median_latency_s, ...m.failures,
    };
    // The two NemoChonk rows report zero input tokens despite receiving the
    // same prompts. Leave that measurement absent until the publisher confirms it.
    if (+s.mean_tokens_in > 0) metrics.inputTokens = +s.mean_tokens_in;
    else check(name.startsWith('NemoChonk-Nano '), 'input tokens for ' + name);
    const cost = m.cost_per_success_usd;
    check(s.cost_basis === m.cost_basis, 'cost basis for ' + name);
    if (m.weights === 'open') {
      check(cost === null && m.cost_basis === 'local' && s.cost_per_verified_success_usd === '', 'hardware cost for ' + name);
    } else {
      const basis = m.maker === 'Anthropic' ? 'list_price_estimate' : m.maker === 'DeepSeek' ? 'recorded_plus_truncation_estimate' : '';
      check(m.weights === 'api' && basis && m.cost_basis === basis && cost !== null && cost > 0 &&
        agrees(s.cost_per_verified_success_usd, cost, 6), 'API cost for ' + name);
      metrics.costPerSuccess = cost;
    }
    const rows = tasks.filter(r => r.model === name);
    const byType = new Map(rows.map(r => [r.task_type, r]));
    check(byType.size === 12 && rows.length === 12 && keys(m.families, Object.keys(families)), 'task coverage for ' + name);
    let total = 0;
    for (const [k, [, types]] of Object.entries(families)) {
      let passed = 0;
      for (const t of types) {
        const r = byType.get(t);
        check(r && r.tasks_scored === '18' && /^\d+$/.test(r.passed) && +r.passed <= 18 &&
          /^\d\.\d{4}$/.test(r.pass_rate) && agrees(r.pass_rate, +r.passed / 18), t + ' for ' + name);
        passed += +r.passed;
        metrics[t] = Number((+r.pass_rate * 100).toFixed(2));
      }
      total += passed;
      check(m.families[k] === passed / (types.length * 18) && agrees(s['family_' + k], m.families[k]), k + ' for ' + name);
      metrics[k] = m.families[k] * 100;
    }
    check(total === m.passed && keys(m.difficulty, difficulty), 'task totals for ' + name);
    let levels = 0;
    for (const d of difficulty) {
      const value = m.difficulty[d];
      check(rate(value) && count(value * 72) && agrees(s['difficulty_' + d], value), 'difficulty for ' + name);
      levels += value * 72;
      metrics['level' + d] = value * 100;
    }
    check(levels === m.passed, 'level totals for ' + name);
    const setting = [m.weights === 'open' ? 'Open weights' : 'API', m.quant, 'reasoning ' + run[5], run[2] + ' context', run[3] + ' output', 'temperature ' + run[4], m.runs_on].join(' · ');
    return { model: name, setting, score: m.rate * 100, low: m.ci_low * 100, high: m.ci_high * 100,
      tokens: +s.mean_tokens_out, metrics, preserveSourceNumbers: true };
  });
}

const board: Leaderboard = {
  benchmark: 'artvs', url, feed: feeds.map(file => url + file).join(', '),
  terms: 'ARTVS publishes the results under CC BY 4.0. Rates here use percentages.',
  aliases, aliasesOnly: true, parts, stats,
  async fetch() {
    const bodies: string[] = [];
    for (const file of feeds) bodies.push(await fetchText(url + file));
    const rows = artvsRows(bodies[0], bodies[1], bodies[2], bodies[3]);
    preservePublishedResults('artvs', rows, name => Object.hasOwn(aliases, name) ? aliases[name] : undefined);
    return rows;
  },
};
export default board;
