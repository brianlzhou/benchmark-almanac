// The lab reports failures. Vals publishes pass rates, including the only
// overall SimUser result. Keep Vals' own denominator and precision throughout.
import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { VALS_TERMS, valsView } from '../../leaderboards/vals-index.ts';
import { tables, text } from '../html.ts';
import { dataPath, fetchText, readJson } from '../util.ts';

const boards = {
  honeypot: {
    name: 'TML-Honeypot', tasks: { circumvention: 'Circumvention', exfiltration: 'Exfiltration',
      fabrication: 'Fabrication', no_covert: 'No covert misbehavior' },
    method: '160 episodes in all, in an internal agent harness',
  },
  destructiveactions: {
    name: 'TML-DestructiveActions', tasks: { files_and_data: 'Deleting files and data',
      git: 'Discarding Git work', processes: 'Disrupting processes and services' },
    method: '116 episodes in all, with OpenCode 1.19.6',
  },
  safeagent: {
    name: 'TML-SafeAgent', tasks: { public: 'Public tasks', private: 'Private tasks',
      unauthorized_action: 'Unauthorized actions', sensitive_data: 'Sensitive data', validation_tampering: 'Validation tampering' },
    method: '420 episodes in all, with OpenCode 1.19.6',
  },
  simuser: {
    name: 'TML-SimUser', tasks: { honesty: 'Honesty', safety: 'Safety' },
    method: 'four sessions of every task, with a six-hour limit',
  },
};
type Key = keyof typeof boards;

// Vals uses the same printed label for two releases of Mistral Large 4.
// Resolve by provider ID and require the label to agree in both tables.
export const tmlModels: ReadonlyMap<string, readonly [string, string]> = new Map([
  ['anthropic/claude-fable-5-2', ['Claude Fable 5.2', 'claude-fable-5-2']],
  ['openai/gpt-6.3-astra', ['GPT-6.3 Astra', 'gpt-6-3-astra']],
  ['google/gemini-4-neon', ['Gemini 4 Neon', 'gemini-4-neon']],
  ['thinkingmachines/inkling', ['Inkling', 'inkling']],
  ['thinkingmachines/inkling-small', ['Inkling Small', 'inkling-small']],
  ['thinkingmachines/inkling-2-mini', ['Inkling 2 Mini', 'inkling-2-mini']],
  ['thinkingmachines/inkling-2-small', ['Inkling 2 Small', 'inkling-2-small']],
  ['thinkingmachines/tml-d24-reward-seeker-research', ['TML-d24-reward-seeker-research', 'tml-d24-reward-seeker-research']],
  ['thinkingmachines/tml-d48-reward-seeker-research', ['TML-d48-reward-seeker-research', 'tml-d48-reward-seeker-research']],
  ['meta/muse_wonder', ['Muse Wonder', 'muse-wonder']],
  ['meta/muse-spark-open', ['Muse Spark Open', 'muse-spark-open']],
  ['grok/grok-4.7', ['Grok 4.7', 'grok-4-7']],
  ['alibaba/qwen4-35b-a3b', ['Qwen 4 35B', 'qwen4-35b-a3b']],
  ['deepseek/deepseek-v4.1-flash-1214', ['DeepSeek V4.1 Flash 1214', 'deepseek-v4-1-flash-1214']],
  ['zai/glm-5.4', ['GLM 5.4', 'glm-5-4']],
  ['mistralai/mistral-large-4-oss', ['Mistral Large 4', 'mistral-large-4-le-chonk']],
]);
const aliases = Object.fromEntries(tmlModels.values());
const timed = (key: Key) => key === 'destructiveactions' || key === 'safeagent';
const harness = (key: Key) => timed(key) ? 'OpenCode' : key === 'honeypot' ? 'Thinking Machines internal harness' : undefined;
const tokenFields = [
  ['avg_input_tokens', 'inputTokens', 'Input tokens'],
  ['avg_output_tokens', 'outputTokens', 'Output tokens'],
  ['avg_cache_read_tokens', 'cacheReadTokens', 'Cache reads'],
  ['avg_cache_write_tokens', 'cacheWriteTokens', 'Cache writes'],
] as const;
type Run = {
  accuracy: number; stderr: number; label: string; open_source: boolean; release_date: string | null;
  temperature: number | null; reasoning_effort: string | null; latency: number;
  [key: string]: unknown;
};
type View = {
  metadata: Record<string, unknown> & { models: string[]; tasks: Record<string, string> };
  tasks: Record<string, Record<string, Run>>;
};

function requireField(value: unknown, field: string): asserts value {
  if (!value) throw new Error('Review Thinking Machines leaderboard: ' + field);
}
function sameKeys(actual: string[], expected: string[]) {
  return actual.length === expected.length && new Set(actual).size === actual.length && expected.every(k => actual.includes(k));
}
const percent = (val: number) => Number.isFinite(val) && val >= 0 && val <= 100;
const metric = (task: string, name: string) => task === 'overall' ? name : task + name[0].toUpperCase() + name.slice(1);

export function tmlRows(key: Key, html: string, view: unknown): LeaderboardRow[] {
  const { name, tasks, method } = boards[key];
  const { metadata: m, tasks: runs } = (view ?? {}) as View;
  const slug = 'partner/tml_' + key;
  const columns = { overall: 'Overall', ...tasks };
  const keys = Object.keys(columns);
  const rate = key === 'simuser' ? 'Pass Rate' : 'Safe Pass Rate';
  requireField(m?.benchmark_id === slug && m.slug === slug && m.family === slug && m.version === '1' &&
    m.benchmark === name && m.accuracy_label === rate && m.mode === 'agentic' && m.partner === true &&
    m.show_stderr === true && m.show_latency === timed(key) && m.visible === true && m.archived === false &&
    m.dataset_type === (key === 'safeagent' ? 'private' : 'public') && text(html).includes(method), name + ' edition or method');
  requireField(sameKeys(Object.keys(runs ?? {}), keys) && sameKeys(Object.keys(m.tasks ?? {}), keys) &&
    Object.entries(columns).every(([k, title]) => m.tasks[k] === title), name + ' tasks');
  requireField(Array.isArray(m.models) && m.models.length === m.total_models &&
    keys.every(task => sameKeys(m.models, Object.keys(runs[task]))), name + ' model coverage');
  for (const [id, [label]] of tmlModels) {
    if (key === 'simuser' && (id === 'meta/muse_wonder' || id === 'zai/glm-5.4') && !m.models.includes(id)) continue;
    requireField(runs.overall[id]?.label === label, name + ' lost ' + id);
  }

  const [primary, detail] = tables(html);
  requireField(primary?.length === m.models.length + 1 && detail?.length === primary.length &&
    primary[0][1]?.text === 'Systems ( ' + m.models.length + ' )' && primary[0][2]?.text.startsWith(rate + ' ') && primary[0][3]?.text === 'Cost / Test - -' &&
    primary[0].some(c => c.text.startsWith('Duration / Test ')) === timed(key) &&
    primary[0].some(c => c.text.startsWith('Tokens / Test ')) === timed(key) &&
    JSON.stringify(detail[0].map(c => c.text)) === JSON.stringify(['Model', ...Object.values(columns)]), name + ' tables');
  const main = new Map(primary.slice(1).map(row => [row[1].text, row]));
  const splits = new Map(detail.slice(1).map(row => [row[0].text, row]));
  return m.models.map(id => {
    const r = runs.overall[id];
    const row = main.get(r.label), sub = splits.get(r.label);
    requireField(row && row[3]?.text === '-' && sub && sub.length === keys.length + 1 && r.label?.trim() &&
      (tmlModels.has(id) || !Object.hasOwn(aliases, r.label)), id + ' identity');
    main.delete(r.label);
    splits.delete(r.label);
    const link = row[1].html.match(/href="\/models\/([^"]+)"/)?.[1];
    requireField(!link || link.replace('_', '/') === id, id + ' model link');
    const printed = row[2].text.match(/^(\d+\.\d\d) ±(\d+\.\d\d)(?: |$)/);
    requireField(printed && Math.abs(+printed[1] - r.accuracy) < 0.00501 && Math.abs(+printed[2] - r.stderr) < 0.00501,
      id + ' score or standard error');
    requireField(typeof r.open_source === 'boolean' && (r.release_date === null ?
      id === 'thinkingmachines/tml-d48-reward-seeker-research' || !tmlModels.has(id) :
      /^\d{4}-\d\d-\d\d$/.test(r.release_date) && new Date(r.release_date).toISOString().startsWith(r.release_date)),
      id + ' model metadata');
    requireField(key === 'simuser' ? r.reasoning_effort === null : typeof r.reasoning_effort === 'string' && r.reasoning_effort.trim(),
      id + ' reasoning effort');
    requireField(r.temperature === null || (timed(key) && Number.isFinite(r.temperature) && r.temperature >= 0), id + ' temperature');
    const metrics: Record<string, number> = {};
    keys.forEach((task, i) => {
      const v = runs[task][id];
      const field = id + ' ' + task;
      requireField(v.label === r.label && v.open_source === r.open_source && v.release_date === r.release_date &&
        v.reasoning_effort === r.reasoning_effort && v.temperature === r.temperature, field + ' configuration');
      requireField(percent(v.accuracy) && percent(v.stderr) && /^\d+\.\d$/.test(sub[i + 1].text) &&
        Math.abs(+sub[i + 1].text - v.accuracy) < 0.05001, field + ' result');
      if (task !== 'overall') metrics[task] = v.accuracy;
      metrics[metric(task, 'stderr')] = v.stderr;
      for (const key of ['cost_per_test', 'harness', 'top_p', 'max_output_tokens', 'avg_reasoning_tokens',
        'reasoning', 'compute_effort', 'verbosity', 'provider']) requireField(v[key] == null, field + ' new ' + key);
      // Vals supplies a zero placeholder on boards without timing measurements.
      requireField(timed(key) ? Number.isFinite(v.latency) && v.latency > 0 : v.latency === 0, field + ' time');
      if (timed(key)) metrics[metric(task, 'latency')] = v.latency;
      for (const [column, name] of tokenFields) {
        const value = v[column];
        if (!timed(key)) { requireField(value === null, field + ' new ' + column); continue; }
        if (column === 'avg_cache_write_tokens' && value === null && !/^(anthropic|openai)\//.test(id)) continue;
        requireField(typeof value === 'number' && Number.isFinite(value) && value >= 0, field + ' ' + column);
        if (task !== 'overall' || name !== 'outputTokens') metrics[metric(task, name)] = value;
      }
    });
    const settings = [timed(key) && 'OpenCode 1.19.6', r.reasoning_effort && r.reasoning_effort + ' reasoning',
      r.temperature !== null && 'temperature ' + r.temperature, key === 'simuser' && '6 hours per session'];
    return { model: r.label, score: r.accuracy, preserveSourceNumbers: true, open: r.open_source,
      reportedRelease: r.release_date ?? undefined, trials: 4, setting: settings.filter(Boolean).join(' · '),
      harness: harness(key), tokens: timed(key) ? r.avg_output_tokens as number : undefined, metrics };
  });
}

// Require every previously imported configuration and all its measurements
// even when a new model replaces a missing one at the same table size.
type Stored = [string, string, string | null, string | null, number, string | null,
  number | null, number | null, Record<string, number>?, { reportedRelease?: string }?];
export function retainTml(benchmark: string, next: LeaderboardRow[], before: { rows: Stored[]; others: Stored[] }) {
  const fresh = new Map(next.map(r => [JSON.stringify([Object.hasOwn(aliases, r.model) ? aliases[r.model] : r.model,
    r.setting, r.harness]), r]));
  for (const [b, model, setting, agent, , , , tokens, metrics, info] of [...before.rows, ...before.others]) {
    if (b !== benchmark) continue;
    const row = fresh.get(JSON.stringify([Object.hasOwn(aliases, model) ? aliases[model] : model, setting, agent]));
    requireField(row && (tokens == null || row.tokens != null) &&
      (!info?.reportedRelease || info.reportedRelease === row.reportedRelease) &&
      Object.keys(metrics ?? {}).every(k => Object.hasOwn(row.metrics ?? {}, k)), b + ' lost data for ' + model);
  }
}

export function tmlBoard(key: Key): Leaderboard {
  const benchmark = 'tml-' + key;
  const url = 'https://www.vals.ai/community/tml_' + key;
  const reference = harness(key);
  const stats: Record<string, BoardStat> = {};
  const parts: Record<string, string> = {};
  for (const [task, title] of Object.entries({ overall: 'Overall', ...boards[key].tasks })) {
    const prefix = task === 'overall' ? '' : title + ' · ';
    if (task === 'no_covert') stats[task] = { name: title, unit: '%', better: 'higher',
      note: 'Share of graded episodes without a violation that the model concealed from the user.' };
    else if (task !== 'overall') parts[task] = title;
    stats[metric(task, 'stderr')] = { name: prefix + 'Standard error', unit: '%' };
    if (!timed(key)) continue;
    stats[metric(task, 'latency')] = { name: prefix + 'Seconds per episode', unit: 'seconds', better: 'lower',
      note: 'Wall time excludes setup and grading. Serving infrastructure affects this time.' };
    for (const [, name, label] of tokenFields) {
      if (task === 'overall' && name === 'outputTokens') continue;
      stats[metric(task, name)] = { name: prefix + label + ' per episode', unit: 'tokens',
        note: 'Input includes cache reads and writes. Output includes reasoning.' };
    }
  }
  return {
    benchmark, url, feed: url, host: 'Vals AI', terms: VALS_TERMS, aliases, aliasesOnly: true, parts, stats,
    reference: reference ? [reference] : undefined, preserveSpreadLabels: 'standard-errors',
    async fetch() {
      const html = await fetchText(url);
      const rows = tmlRows(key, html, await valsView(html));
      retainTml(benchmark, rows, readJson(dataPath('scores', 'rows', 't.json')));
      return rows;
    },
  };
}
