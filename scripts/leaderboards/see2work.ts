// The authors' machine-readable transcription of Table 2 and the counts on page 7.
// Rubric pass rate pools individual criteria. All-pass uses complete tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { preservePublishedResults } from '../lib/boards/preserve-published-results.ts';

const feed = 'https://see2work.github.io/assets/data/leaderboard.json?release=final-20261127';
const harnesses = { 'codex-cli': 'Codex CLI', 'claude-code': 'Claude Code', opencode: 'OpenCode' };
const roster: [string, string, keyof typeof harnesses, string][] = [
  ['gpt-6-astra', 'GPT-6-Astra', 'codex-cli', 'gpt-6-astra'],
  ['gpt-6-1-sol', 'GPT-6.1-Sol', 'codex-cli', 'gpt-6-1-sol'],
  ['opus-5-5', 'Opus-5.5', 'claude-code', 'claude-opus-5-5'],
  ['sonnet-5', 'Sonnet-5', 'claude-code', 'claude-sonnet-5'],
  ['opus-4-8', 'Opus-4.8', 'claude-code', 'claude-opus-4-8'],
  ['kimi-k3', 'Kimi-K3', 'opencode', 'kimi-k3'],
  ['qwen-3-8-27b', 'Qwen-3.8-27B', 'opencode', 'qwen-3-8-27b'],
  ['deepseek-v4-1-flash', 'DeepSeek-V4.1-Flash', 'opencode', 'deepseek-v4-1-flash'],
  ['glm-5-3-flash', 'GLM-5.3-Flash', 'opencode', 'glm-5-3-flash'],
];
const aliases = Object.fromEntries(roster.map(([, name, , model]) => [name, model]));
const domains = {
  media: 'Media and communication', health: 'Healthcare and care', software: 'Software and interaction',
  architecture: 'Architecture and infrastructure', business: 'Business and operations', law: 'Law and public safety',
  education: 'Education and coaching', science: 'Science, environment and geography', product: 'Product and manufacturing',
};
type Result = {
  id: string; name: string; harnessId: string; harness: string; reasoningSetting: string;
  rpr: number; allPassPercent: number; allPassCount: number; domainRpr: Record<string, number>;
};
type Release = {
  schema: string; schemaVersion: number; benchmark: string;
  source: { document: string; table: string; tablePage: number; allPassCountsPage: number };
  scope: { taskCount: number; allPassDenominator: number; configurationCount: number; reasoningSetting: string };
  metrics: { id: string; field: string; countField?: string; denominator?: number; unit: string; higherIsBetter: boolean }[];
  domainOrder: { id: string }[]; models: Result[];
};

function check(ok: unknown, key: string): asserts ok {
  if (!ok) throw new Error('Review See2Work paper results: ' + key);
}
export function seeRows(data: unknown): LeaderboardRow[] {
  const x = data as Release;
  check(x?.schema === 'see2work.leaderboard' && x.schemaVersion === 1 && x.benchmark === 'See2Work' &&
    x.source?.document === 'https://arxiv.org/pdf/2612.39200' && x.source.table === 'Table 2' &&
    x.source.tablePage === 6 && x.source.allPassCountsPage === 7, 'edition');
  check(x.scope?.taskCount === 120 && x.scope.allPassDenominator === 120 && x.scope.reasoningSetting === 'default' &&
    x.scope.configurationCount === roster.length && Array.isArray(x.models) && x.models.length === roster.length, 'task or run count');
  check(Array.isArray(x.metrics) && x.metrics.length === 3 && x.metrics.every(m => m.unit === 'percent' && m.higherIsBetter === true) &&
    x.metrics.some(m => m.id === 'rpr' && m.field === 'rpr') && x.metrics.some(m => m.id === 'domainRpr' && m.field === 'domainRpr') &&
    x.metrics.some(m => m.id === 'allPass' && m.field === 'allPassPercent' && m.countField === 'allPassCount' && m.denominator === 120),
    'metric definitions');
  const keys = Object.keys(domains);
  check(Array.isArray(x.domainOrder) && x.domainOrder.length === keys.length &&
    keys.every(k => x.domainOrder.some(d => d.id === k)), 'domain list');
  const byId = new Map(x.models.map(r => [r.id, r]));
  const rate = (n: number) => Number.isFinite(n) && n >= 0 && n <= 100;
  return roster.map(([id, model, h]) => {
    const r = byId.get(id);
    check(r && r.name === model && r.harnessId === h && r.harness === harnesses[h] && r.reasoningSetting === 'default', id);
    check(rate(r.rpr) && rate(r.allPassPercent) && Number.isInteger(r.allPassCount) && r.allPassCount >= 0 && r.allPassCount <= 120 &&
      Math.abs(r.allPassPercent - 100 * r.allPassCount / 120) <= 0.05, id + ' whole-test results');
    check(Object.keys(r.domainRpr ?? {}).length === keys.length && keys.every(k => rate(r.domainRpr[k])), id + ' domains');
    return { model, harness: r.harness, setting: 'Default reasoning effort', score: r.rpr, preserveSourceNumbers: true,
      metrics: { allPass: r.allPassPercent, tasksPassed: r.allPassCount, ...r.domainRpr } };
  });
}

const board: Leaderboard = {
  benchmark: 'see2work', static: 'paper', url: 'https://arxiv.org/pdf/2612.39200v1#page=6', feed,
  terms: 'The project site publishes this public JSON transcription of Table 2 and the task counts on page 7.',
  aliases, aliasesOnly: true, harnesses: 'system',
  headline: 'Each result covers a model and its harness. The authors pool rubric criteria across 120 tasks.',
  parts: Object.fromEntries(Object.entries(domains).map(([k, name]) => [k, { name, group: 'Domain' }])),
  measures: { allPass: 'all-pass' },
  stats: {
    allPass: { name: 'All-pass', unit: '%', better: 'higher', note: 'Share of tasks that passed every criterion.' },
    tasksPassed: { name: 'Tasks passed', unit: 'count', better: 'higher', note: 'Complete passes out of 120 tasks.' },
  },
  async fetch() {
    const rows = seeRows(JSON.parse(await fetchText(feed)));
    preservePublishedResults('see2work', rows, name => aliases[name]);
    return rows;
  },
};
export default board;
