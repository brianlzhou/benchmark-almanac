// The lab's December 18 launch ranks the trainer and harness together.
// TinkerBench-AA and the separate four-task budget study use different protocols.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable, MeasureTables } from '../../src/lib/measure-tables.ts';
import { tables, text } from '../lib/html.ts';
import { dataPath, fetchText, readJson } from '../lib/util.ts';

const feed = 'https://thinkingmachines.ai/news/tinkerbench/';
const aliases: Record<string, string> = {
  'GPT-6.3 Astra': 'gpt-6-3-astra', 'GPT-6.2 Astra': 'gpt-6-2-astra', 'GPT-6.2 Sol': 'gpt-6-2-sol',
  'Fable 5.2': 'claude-fable-5-2', 'Opus 5.5': 'claude-opus-5-5', 'Haiku 5.5': 'claude-haiku-5-5',
  'Sonnet 5': 'claude-sonnet-5', 'Gemini 4 Neon': 'gemini-4-neon', 'Gemini 4 Carbon': 'gemini-4-carbon',
  'Kimi K3.1 Pro': 'kimi-k3-1-pro', 'Amazon Ergo 1.0': 'amazon-ergo',
  'DeepSeek V4.1 Flash 1214': 'deepseek-v4-1-flash-1214', 'Inkling 2 Small': 'inkling-2-small',
};
// Each launch harness is versioned. Confirm the destination of both published-table links.
const harnesses = new Map([
  ['Codex 0.163.0', 'codex'], ['Claude Code 2.1.154', 'claude-code'], ['OpenCode 2.5.1', 'opencode'],
  ['Kimi Code 2.10.0', 'kimi-code'], ['Antigravity 1.5.27', 'antigravity'],
]);
const headers = ['Trainer model', 'Pareto lift (/100)', 'Performance gain', 'Cost reduction', 'Tinker $', 'Inference $', 'Avg completion time'];
function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review the TinkerBench launch report: ' + field);
}
function figure(html: string, id: string) {
  const parts = html.split('<figure id="tinkerbench-' + id + '"');
  check(parts.length === 2 && parts[1].includes('</figure>'), id);
  return parts[1].split('</figure>')[0];
}

// The stored studies preserve the original column labels, versioned harnesses
// and row links. Require the report and both accessible chart series to agree.
export function tinkerRows(html: string, studies: MeasureTable[]): LeaderboardRow[] {
  const launch = studies.find(t => t.key === 'trainer-harness-launch');
  const totals = studies.find(t => t.key === 'combined-agent-cost');
  const names = Object.keys(aliases);
  const report = text(html);
  check(launch?.rows.length === names.length && totals?.rows.length === names.length &&
    report.includes('TinkerBench contains 20 tasks') && report.includes('TinkerBench runs without internet access') &&
    report.includes('average Pareto lift over 3 independent runs with $250 in Tinker budget'), 'protocol');
  const parsed = tables(figure(html, 'leaderboard'));
  check(parsed.length === 1 && parsed[0].length === names.length + 1 &&
    JSON.stringify(parsed[0][0].map(c => c.text)) === JSON.stringify(headers), 'columns or size');
  const bars = figure(html, 'score-bars').match(/aria-label="Bar chart of trainer models ranked by TinkerBench score: ([^"]+)\."/);
  const chart = figure(html, 'cost');
  const costs = chart.match(/aria-label="TinkerBench score against mean Tinker plus agent inference cost per run: ([^"]+)\."/);
  const ranks = bars?.[1].split(', '), spending = costs?.[1].split('; ');
  const credits = chart.match(/aria-label="TinkerBench score against mean Tinker cost per run: ([^"]+)\."/);
  const training = credits?.[1].split('; ');
  check(ranks?.length === names.length && spending?.length === names.length && training?.length === names.length, 'chart coverage');
  const seen = new Set<string>();
  return parsed[0].slice(1).map(([label, ...cells], i) => {
    const match = label.html.match(/^<span>([^<]+)<span class="tinkerbench-harness">([^<]+)<\/span><\/span>$/);
    check(match, 'trainer and harness');
    const [, model, harness] = match;
    const original = launch.rows.find(r => r.label === model), total = totals.rows.find(r => r.label === model);
    check(Object.hasOwn(aliases, model) && !seen.has(model) && original && total && original.model === aliases[model] &&
      total.model === original.model && original.setting === harness && total.setting === harness &&
      original.harnessId && original.harnessId === harnesses.get(harness) && original.harnessId === total.harnessId, model);
    seen.add(model);
    const [score, gain, ratio, tinker, inference, hours] = original.values;
    const cost = total.values[0];
    check(original.values.length === 6 && total.values.length === 1, model + ' column count');
    check([score, gain, ratio, tinker, inference, hours, cost].every(Number.isFinite) && score != null && gain != null &&
      ratio != null && tinker != null && inference != null && hours != null && cost != null, model + ' measurements');
    const printed = [score.toFixed(1), '+' + gain.toFixed(1), ratio + '×', '$' + tinker, '$' + inference, hours.toFixed(1) + ' hrs'];
    check(cells.length === printed.length && cells.every((c, j) => c.text === printed[j]), model + ' expanded results');
    const shortName = model === 'DeepSeek V4.1 Flash 1214' ? 'DeepSeek V4.1 Flash' : model;
    check(ranks[i] === shortName + ' ' + printed[0] && spending[i] === ranks[i] + ' at $' + cost &&
      training[i] === ranks[i] + ' at $' + tinker, model + ' charts');
    // Three combined costs differ by $1 from the sum of the rounded components.
    return { model, harness, score, cost, trials: 3, setting: '20 tasks · $250 Tinker budget',
      metrics: { tinkerSpend: tinker, agentInference: inference, completionHours: hours }, preserveSourceNumbers: true };
  });
}

const board: Leaderboard = {
  benchmark: 'tinkerbench', url: feed + '#tinkerbench-leaderboard', feed, static: 'paper',
  host: 'Thinking Machines Lab and Proximal',
  terms: 'The lab’s robots.txt permits this page. The authors publish aggregate results in Figure 5 and the cost chart of their December 18 launch report.',
  aliases, aliasesOnly: true, harnesses: 'system', costPer: 'run',
  stats: {
    tinkerSpend: { name: 'Tinker spending per run', unit: 'usd', better: 'lower' },
    agentInference: { name: 'Trainer inference per run', unit: 'usd', better: 'lower' },
    completionHours: { name: 'Mean completion time', unit: 'hours', better: 'lower' },
  },
  chart: {
    title: 'TinkerBench score and combined spending',
    note: 'The lab reports mean Tinker and trainer inference spending per run. Each trainer used the listed harness.',
    x: { key: 'cost', label: 'Combined spending per run', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Pareto lift', unit: 'points', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed);
    return tinkerRows(html, readJson<MeasureTables>(dataPath('measure-tables.json')).tinkerbench);
  },
};
export default board;
