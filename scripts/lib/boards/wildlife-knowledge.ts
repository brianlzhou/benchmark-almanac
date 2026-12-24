// The V1 page ranks only main runs. Lower settings can beat the leading main
// result, so they must stay out of the scores supplied to bestPerModel.
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';

type Result = { value: number; low: number; high: number; rank?: number; rank_low?: number; rank_high?: number };
type Answers = { correct: number; wrong: number; blank: number; rejected_as_invented: number };
type Entry = {
  id: string; display_name: string; route: string; provider_route: string; reasoning: string; open_weights: boolean;
  combined: Result; tasks: Record<string, Result>; parts: Record<string, Result>;
  attempts: Record<string, Answers>; list_attempts: Record<string, { asked: number; attempted: number; recall_when_attempted: number }>;
  cost_usd: number; cost_per_100_usd: number; mean_output_tokens: number;
};
export interface WildlifeData {
  schema: string; prompt_version: string; settings: { interval: string; resamples: number };
  tasks: { id: string; short: string }[]; models: Entry[]; other_levels: Entry[];
}
const tasks = ['Taxonomy', 'Existence', 'Red List', 'Native range', 'Introduced range',
  'Checklists', 'Common names', 'Authority', 'Invasive species', 'Nomenclature'];
const parts: Record<string, string> = {
  'P2.fictitious_detected': 'Invented names rejected', 'P2.real_recognised': 'Real names accepted',
  'P2.red_list_balanced': 'Category accuracy', 'P7.standard_name': 'Standard English name',
  'P3.recorded_alien': 'Recorded as alien',
};
const attempts = ['1', '3', '7', '8', '10'];
const levels: Record<string, string[]> = {
  'google/gemini-3.8-flash': ['low', 'medium'], 'google/gemini-4-neon': ['low', 'medium'],
  'google/gemini-4-hydrogen': ['low', 'medium'], 'openai/gpt-6.3-astra': ['low', 'medium'],
  'openai/gpt-6.2-sol': ['low', 'medium'], 'anthropic/claude-sonnet-5-5-default': ['low'],
};
function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error('Review Wildlife Knowledge ' + detail);
}
const count = (v: number) => Number.isSafeInteger(v) && v >= 0;
const probability = (v: number) => Number.isFinite(v) && v >= 0 && v <= 1;
const pct = (v: number) => Number((100 * v).toPrecision(15));
const series = (m: Entry, key: string) => key === 'combined' ? m.combined : m.tasks[key] ?? m.parts[key];
const labels = { ...Object.fromEntries(tasks.map((name, i) => [String(i + 1), name])), ...parts };
const groups = [
  { key: 'tasks-1-5', title: 'tasks 1–5', keys: ['1', '2', '3', '4', '5'] },
  { key: 'tasks-6-10', title: 'tasks 6–10', keys: ['6', '7', '8', '9', '10'] },
  { key: 'components', title: 'individual components', keys: Object.keys(parts) },
];

function validate(d: WildlifeData) {
  check(d.prompt_version === 'wildlife-knowledge-prompts-v5-20261030' && d.settings.interval === '95%' &&
    d.settings.resamples === 10000 && d.tasks.length === tasks.length &&
    tasks.every((label, i) => d.tasks[i].id === String(i + 1) && d.tasks[i].short === label), 'protocol');
  const byId = new Map(d.models.map(m => [m.id, m]));
  const other = new Set(d.other_levels.map(m => m.id));
  check(other.size === d.other_levels.length && Object.entries(levels).every(([id, efforts]) =>
    efforts.every(effort => other.has(id + '@' + effort))), 'lower reasoning coverage');
  for (const m of d.other_levels) {
    const parent = byId.get(m.id.split('@')[0]);
    check(parent && parent.display_name === m.display_name && parent.open_weights === m.open_weights &&
      parent.route === 'kaggle' && m.route === parent.route && m.provider_route === parent.provider_route &&
      ['low', 'medium'].includes(m.reasoning) && m.id === parent.id + '@' + m.reasoning, 'lower reasoning identity');
  }
  for (const m of [...d.models, ...d.other_levels]) {
    check(m.provider_route?.trim() && (m.route !== 'kaggle' || m.provider_route === 'kaggle') &&
      [m.cost_usd, m.cost_per_100_usd, m.mean_output_tokens].every(v => Number.isFinite(v) && v > 0) &&
      Math.abs(m.cost_per_100_usd * 1.85 - m.cost_usd) < 0.00002, 'reported usage for 185 questions');
    check(Object.keys(m.tasks).length === 10 && Object.keys(m.parts).length === 5 &&
      Object.keys(parts).every(key => Object.hasOwn(m.parts, key)) &&
      tasks.every((_, i) => Object.hasOwn(m.tasks, i + 1)), 'task coverage');
    for (const v of [m.combined, ...Object.values(m.tasks), ...Object.values(m.parts)]) {
      check([v.value, v.low, v.high].every(probability) && v.low <= v.value && v.value <= v.high, 'score interval');
      const ranks = [v.rank, v.rank_low, v.rank_high];
      if (byId.has(m.id)) {
        check(ranks.every(r => r !== undefined && Number.isFinite(r) && r >= 1 && r <= d.models.length) &&
          v.rank_low! <= v.rank! && v.rank! <= v.rank_high!, 'rank interval');
      } else check(ranks.every(r => r === undefined), 'unexpected lower reasoning rank');
    }
    // Check the published equal-weight score. Never supply an inferred score.
    check(Math.abs(Object.values(m.tasks).reduce((s, v) => s + v.value, 0) / 10 - m.combined.value) < 1e-10, 'combined score');
    check(Object.keys(m.attempts).length === attempts.length && Object.keys(m.list_attempts).length === 1, 'answer coverage');
    for (const key of attempts) {
      const a = m.attempts[key];
      const n = key === '3' ? 37 : 20;
      check(a && [a.correct, a.wrong, a.blank, a.rejected_as_invented].every(count) &&
        a.correct + a.wrong + a.blank === n && a.rejected_as_invented <= n, 'answer counts');
    }
    const list = m.list_attempts['5'];
    check(list && list.asked === 21 && count(list.attempted) && list.attempted > 0 &&
      list.attempted <= list.asked && probability(list.recall_when_attempted), 'introduced range attempts');
  }
}

const stat = (name: string, definition: string, unit = 'count', better: 'lower' | null = null): MeasureColumn =>
  ({ name, definition, unit, kind: 'stat', better });
const score = (name: string, definition: string): MeasureColumn =>
  ({ name, definition, unit: '%', kind: 'score', better: 'higher' });
function bounds(name: string, rank: boolean) {
  const description = rank ? 'bootstrap rank range' : 'score interval';
  return ['Low', 'High'].map(end => stat(name + ' ' + end.toLowerCase(),
    end + ' end of the 95% ' + description + ' for ' + name + '.', rank ? 'rank' : '%'));
}
const usage = [
  stat('Run cost', 'Reported charge for the scored run.', 'USD', 'lower'),
  stat('Per 100 questions', 'Reported cost per 100 questions, including reasoning.', 'USD', 'lower'),
  stat('Output tokens', 'Mean output tokens per question.', 'tokens'),
];
const costs = (m: Entry) => [m.cost_usd, m.cost_per_100_usd, m.mean_output_tokens];
const interval = (r: Result) => [pct(r.value), pct(r.low), pct(r.high)];
const rank = (r: Result) => [r.rank!, r.rank_low!, r.rank_high!];

export function wildlifeTables(d: WildlifeData, resolve: (name: string) => string | undefined, source: string, retrieved: string) {
  validate(d);
  const tables: MeasureTable[] = [];
  const lower = 'Single-pass Kaggle results at low or medium reasoning. WildlifeBench excludes these runs from the main ranking.';
  const main = 'Main settings only. A rank of 1 is best. Tied models share the average rank.';
  const ranges = 'The ranges cover 95% of 10,000 bootstrap resamples. Small differences can reflect sampling variation.';
  const all = [...d.models, ...d.other_levels];
  function add(key: string, title: string, condition: string, rows: Entry[], columns: MeasureColumn[],
    values: (m: Entry) => number[], displayDecimals?: number, note?: string) {
    tables.push({
      key, title, source, retrieved, condition, columns,
      locator: 'Wildlife Knowledge V1 · ' + (rows === d.models ? 'models' : rows === d.other_levels ? 'other_levels' : 'models and other_levels'),
      ...(displayDecimals === undefined ? {} : { displayDecimals }), ...(note ? { note } : {}),
      rows: [...rows].sort((a, b) => a.id.localeCompare(b.id)).map(m => {
        const model = resolve(m.display_name);
        const route = m.route === 'kaggle' ? 'Kaggle' : 'OpenRouter via ' + m.provider_route;
        return { label: m.display_name, ...(model ? { model } : {}), setting: route + ' · reasoning ' + m.reasoning, values: values(m) };
      }),
    });
  }
  add('lower-reasoning', 'Low and medium reasoning', lower, d.other_levels,
    [score('Combined', 'The published mean of the ten equally weighted task scores.'), ...bounds('Combined', false), ...usage],
    m => [...interval(m.combined), ...costs(m)], 2, 'The separate reasoning comparison includes some repeated runs. Its estimates can differ from these single-pass results.');
  for (const group of groups) {
    add('lower-' + group.key, 'Low and medium reasoning, ' + group.title, lower, d.other_levels,
      group.keys.flatMap(k => [score(labels[k], 'Published score for ' + labels[k] + '.'), ...bounds(labels[k], false)]),
      m => group.keys.flatMap(k => interval(series(m, k))), 1);
  }
  add('main-rank-and-cost', 'Overall ranks and reported costs', main, d.models,
    [stat('Rank', 'Rank of the combined score.', 'rank', 'lower'), ...bounds('Overall', true), ...usage],
    m => [...rank(m.combined), ...costs(m)], 2, ranges);
  for (const group of groups) {
    add('rank-' + group.key, 'Main ranks for ' + group.title, main, d.models,
      group.keys.flatMap(k => [stat(labels[k], 'Published rank for ' + labels[k] + '.', 'rank', 'lower'), ...bounds(labels[k], true)]),
      m => group.keys.flatMap(k => rank(series(m, k))), 1, ranges);
  }
  for (const keys of [['1', '3', '5'], ['7', '8', '10']]) {
    const fields = ['correct', 'wrong', 'blank', 'rejected_as_invented'] as const;
    const names = ['correct', 'wrong', 'blank', 'rejected as invented'];
    add('answers-' + keys.join('-'), 'Answer counts for tasks ' + keys.join(', '),
      'Each row describes one reasoning setting. Rejections overlap other responses. Do not add them to the answer count.', all,
      keys.flatMap(k => k === '5' ? [
        stat('Ranges asked', 'Introduced range questions.'),
        stat('Ranges attempted', 'Introduced range questions attempted.'),
        stat('Recall on attempts', 'Introduced range recall on attempted questions only.', '%'),
      ] : names.map(name => stat(labels[k] + ' ' + name, 'Answers marked ' + name + ' for ' + labels[k] + '.'))),
      m => keys.flatMap(k => k === '5'
        ? [m.list_attempts[k].asked, m.list_attempts[k].attempted, pct(m.list_attempts[k].recall_when_attempted)]
        : fields.map(field => m.attempts[k][field])), keys.includes('5') ? 2 : undefined,
      keys.includes('10') ? 'Nomenclature counts 20 names across four lists.' : undefined);
  }
  return tables;
}
