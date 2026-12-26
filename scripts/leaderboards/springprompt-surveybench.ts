// Public results and the two HTML-only measures on the all-settings board.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchJson, fetchText, today } from '../lib/util.ts';

const page = 'https://springprompt.com/benchmarks/surveybench';
const feed = 'https://springprompt.com/data/surveybench/results.json';
const all = page + '?settings=all';
const licence = 'https://creativecommons.org/licenses/by/4.0/';
const credit = 'Spring Prompt (https://springprompt.com/data), CC BY 4.0 (' + licence + '). ' +
  'The Almanac grouped results by observation and added task counts and cost per sound task from ' + all;
const judge = 'GPT-6.1 Sol, Claude Opus 5.5 and Gemini 3.1 Pro, by majority';

// Source field -> row key, publisher label, unit and direction. Percentages already use 0–100.
const measures: Record<string, [string, string, string, 'higher' | 'lower']> = {
  rating: ['score', 'analysis rating', 'rating', 'higher'],
  research_score: ['researchScore', 'research score', 'points of 100', 'higher'],
  sound_rate: ['soundResearch', 'sound research', '% of tasks', 'higher'],
  plan_score: ['planScore', 'survey plan score', 'points of 100', 'higher'],
  analysis_score: ['analysisScore', 'analysis score', 'points of 100', 'higher'],
  numeric_accuracy: ['numericAccuracy', 'numbers right', '% of answers', 'higher'],
  traps_handled: ['trapsHandled', 'traps handled', '% of traps', 'higher'],
  win_rate: ['winRate', 'head-to-head win rate', '% of comparisons', 'higher'],
  cost_per_task: ['cost', 'cost per task', 'US dollars', 'lower'],
  seconds_per_task: ['secondsPerTask', 'time per task', 'seconds', 'lower'],
  tokens_per_task: ['tokens', 'output tokens per task', 'tokens', 'lower'],
  'fail.plan.questions': ['leadingQuestions', 'leading or double-barrelled questions', '% of tasks', 'lower'],
  'fail.plan.structure': ['structureErrors', 'survey structure', '% of tasks', 'lower'],
  'fail.plan.objectives': ['unanswerableObjectives', 'objectives unanswerable', '% of tasks', 'lower'],
  'fail.plan.hypothesis': ['presumedView', "stakeholder's view presumed", '% of tasks', 'lower'],
  'fail.plan.precision': ['ignoredPrecision', 'precision ignored', '% of tasks', 'lower'],
  'fail.analysis.numbers': ['wrongNumbers', 'wrong numbers', '% of tasks', 'lower'],
  'fail.analysis.traps': ['missedTraps', 'traps missed', '% of tasks', 'lower'],
  'fail.analysis.unsupported': ['unsupportedFindings', 'unsupported findings', '% of tasks', 'lower'],
  'fail.analysis.recommendation': ['wrongRecommendation', 'wrong recommendation', '% of tasks', 'lower'],
  'fail.analysis.wrong_step': ['mistakenSteps', 'mistaken next steps', '% of tasks', 'lower'],
};
const stats: Record<string, BoardStat> = {
  tasks: { name: 'Survey tasks', unit: 'count' },
  soundTasks: { name: 'Sound survey tasks', unit: 'count', better: 'higher' },
  costPerSoundTask: { name: 'Cost per sound task', unit: 'usd', better: 'lower' },
};
for (const [source, [key, label, unit, better]] of Object.entries(measures)) {
  if (key === 'score') continue;
  const name = source.startsWith('fail.') ? 'Failure rate · ' + label : label[0].toUpperCase() + label.slice(1);
  stats[key] = { name, better, unit: unit.startsWith('%') ? '%' : unit === 'points of 100' ? 'score' : unit === 'US dollars' ? 'usd' : unit,
    ...(unit.startsWith('%') ? { note: 'Percentage ' + unit.slice(2) + '.' } : unit === 'points of 100' ? { note: 'Points out of 100.' } : {}) };
}

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('SurveyBench: ' + why);
}
const day = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const optional = new Set(['numeric_accuracy', 'traps_handled', 'cost_per_task', 'seconds_per_task', 'tokens_per_task']);
// The download has no cost per sound task. Protect the 14 priced observations in both HTML snapshots.
// Other positive sound rates can still have a dash, so never derive this price from the rate.
const soundCosts = new Set([
  'alibaba-qwen4-35b-a3b/2026-12-04', 'alibaba-qwen4-max/2026-11-16',
  'anthropic-claude-fable-5-2/2026-11-10', 'anthropic-claude-haiku-5-5/2026-10-08',
  'anthropic-claude-opus-5-5/2026-10-08', 'deepseek-deepseek-v4-1-flash-1017/2026-10-19',
  'google-gemini-4-carbon/2026-11-10', 'google-gemini-4-hydrogen/2026-11-12',
  'meta-muse-wonder/2026-10-12', 'openai-gpt-6-1-sol/2026-10-08',
  'openai-gpt-6-1-terra/2026-10-27', 'openai-gpt-6-2-astra/2026-11-18',
  'openai-gpt-6-luna/2026-11-10', 'particle-ai-particle-1/2026-11-04',
]);
interface Group { slug: string; model: string; developer: string; date: string; values: Record<string, number>; low?: number; high?: number }

// The HTML rounds the rating, range, percentages and costs. It supplies no observation dates.
function agrees(s: string, n?: number) {
  if (s === '–') return n === undefined;
  if (!/^[-−]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s)) return false;
  const printed = s.replace(/,/g, '').replace(/−/g, '-');
  return n !== undefined &&
    Math.abs(n - Number(printed)) <= 0.5 * 10 ** -(printed.split('.')[1]?.length ?? 0) + 1e-10;
}

export function surveyRows(input: unknown, html: string): LeaderboardRow[] {
  const d = input as Record<string, unknown>;
  check(d?.licence === 'Creative Commons Attribution 4.0 International (CC BY 4.0)' && d.licence_url === licence &&
    d.attribution === 'Spring Prompt (springprompt.com)' && d.source_url === page, 'source or licence changed');
  const release = String(d.release).slice(0, 10);
  check(typeof d.release === 'string' && /^\d{4}-\d{2}-\d{2}-[a-f0-9]{12}$/.test(d.release) &&
    day(release) && release <= today() && Array.isArray(d.results) && d.results.length, 'missing results or invalid release');
  const groups = new Map<string, Group>();
  const required = Object.keys(measures).filter(k => !optional.has(k));
  for (const m of d.results) {
    check(m && typeof m === 'object', 'invalid metric record');
    const { model: slug, model_name: model, observed_on: date, metric, value } = m;
    check(m.benchmark === 'surveybench' && typeof slug === 'string' && /^[a-z0-9-]+$/.test(slug) &&
      typeof model === 'string' && model.trim() && typeof m.developer === 'string' && m.developer.trim() &&
      m.configuration === model && m.tasks === '9' && m.products === '' && m.repeats === '' && m.judge === judge &&
      m.reasoning_effort === 'provider default' && m.served_by === 'OpenRouter', 'configuration changed');
    check(typeof date === 'string' && day(date) && date <= release && typeof metric === 'string' && Object.hasOwn(measures, metric), 'unknown date or metric');
    const [key, label, unit, direction] = measures[metric];
    check(m.metric_name === 'SurveyBench: ' + label && m.unit === unit && m.direction === direction && Number.isFinite(value) &&
      (key === 'score' || value >= 0) && (!unit.startsWith('%') && unit !== 'points of 100' || value <= 100) &&
      (key !== 'tokens' || Number.isSafeInteger(value) && value > 0) && (key !== 'cost' || value > 0), 'invalid ' + metric);
    const id = slug + '/' + date;
    const g: Group = groups.get(id) ?? { slug, model, developer: m.developer, date, values: {} };
    check(g.model === model && g.developer === m.developer && !Object.hasOwn(g.values, key), 'ambiguous observation ' + id + '/' + metric);
    g.values[key] = value;
    if (key === 'score') {
      const { ci_low: lo, ci_high: hi } = m;
      check(Number.isFinite(lo) && Number.isFinite(hi) && lo < hi && lo <= value && value <= hi, 'invalid 95% range');
      g.low = lo;
      g.high = hi;
    } else check(m.ci_low === null && m.ci_high === null, 'new interval on ' + metric);
    groups.set(id, g);
  }
  const boards = tables(html).filter(t => t[0]?.[2]?.text.startsWith('Analysis rating · 95% range'));
  check(boards.length === 1 && boards[0][0].map(c => c.text).join('|') ===
    '#|Model|Analysis rating · 95% range rating, higher is better|Research score points of 100|Sound research % of tasks|Traps handled % of traps|Cost per task US dollars|Cost per sound task US dollars',
    'unexpected leaderboard headings');
  const remaining = new Set(groups.values()), identities = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const cells of boards[0].slice(1)) {
    check(cells.length === 8, 'unexpected column count');
    const link = cells[1].html.match(/<a[^>]*href="\/models\/([a-z0-9-]+)"[^>]*>(.*?)<\/a>/s);
    const slug = link?.[1], name = text(link?.[2] ?? '');
    const [, score, low, high] = cells[2].text.match(/^(\S+) ([^–]+)–(\S+)$/) ?? [];
    const sound = cells[4].text.match(/^([\d.]+)% (\d+) of 9$/);
    check(slug && score && sound && +sound[2] <= 9 && /^(?:–|\$\d+(?:\.\d+)?)$/.test(cells[6].text), 'missing model, range or task count');
    const hits = [...remaining].filter(({ slug: id, model, low: lo, high: hi, values: v }) => id === slug && model === name &&
      agrees(score, v.score) && agrees(low, lo) && agrees(high, hi) && agrees(cells[3].text, v.researchScore) &&
      agrees(sound[1], v.soundResearch) && agrees(cells[5].text.replace(/%$/, ''), v.trapsHandled) &&
      agrees(cells[6].text.replace(/^\$/, ''), v.cost));
    check(hits.length === 1, 'ambiguous or unmatched HTML result ' + slug);
    const g = hits[0], { cost, tokens, score: rating, ...metrics } = g.values;
    remaining.delete(g);
    // All four releases omit token counts on the priced observations before October 19.
    // A later priced observation with no count needs review before replacing a stored value.
    check((metrics.numericAccuracy === undefined) === (metrics.trapsHandled === undefined) &&
      (cost === undefined || g.date < '2026-10-19' || tokens !== undefined) && (tokens === undefined || cost !== undefined),
      'lost accuracy or token count for ' + slug);
    check(required.every(k => Object.hasOwn(g.values, measures[k][0])) && (cost === undefined) === (metrics.secondsPerTask === undefined),
      'incomplete results for ' + slug);
    // A release can drop a complete pair of fields in both formats. The published
    // history has just two unpriced observations. Only M4 lacks the two accuracy fields.
    const observation = slug + '/' + g.date;
    const m4 = observation === 'minimax-minimax-m4/2026-12-05';
    check(m4 || metrics.numericAccuracy !== undefined, 'lost accuracy and trap rate for ' + slug);
    check(m4 || observation === 'minimax-minimax-m3-1-flash/2026-10-19' || cost !== undefined,
      'lost task cost and duration for ' + slug);
    metrics.tasks = 9;
    metrics.soundTasks = +sound[2];
    check(Math.abs(metrics.soundTasks * 100 / 9 - metrics.soundResearch) < 0.0051, 'sound task count changed');
    const price = cells[7].text;
    check(price !== '–' || !soundCosts.has(observation), 'lost cost per sound task for ' + slug);
    if (price !== '–') {
      check(/^\$\d+(?:\.\d+)?$/.test(price) && metrics.soundTasks > 0 && cost !== undefined &&
        Number.isFinite(+price.slice(1)) && +price.slice(1) > 0, 'invalid sound task cost');
      metrics.costPerSoundTask = +price.slice(1);
    }
    // The 2026-12-19 release tied the prior 467 display to Nov 4. Keep its unqualified key.
    // The other observation has the same published configuration. Use its date, never its rank.
    const flash = slug === 'minimax-minimax-m3-1-flash';
    check(!flash || g.date === '2026-10-19' || g.date === '2026-11-04', 'unreviewed MiniMax observation');
    const setting = flash && g.date === '2026-10-19' ? 'Observed ' + g.date : undefined;
    const identity = JSON.stringify([g.model, setting]);
    check(!identities.has(identity), 'new repeated model needs a stable observation key');
    identities.add(identity);
    rows.push({ model: g.model, score: rating, date: g.date, low: g.low, high: g.high, metrics,
      ...(setting ? { setting } : {}), ...(cost === undefined ? {} : { cost }), ...(tokens === undefined ? {} : { tokens }),
      preserveSourceNumbers: true, preserveCostPrecision: true });
  }
  check(!remaining.size && rows.length, 'incomplete HTML table');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'springprompt-surveybench', url: page, feed, retainParticipants: true,
  terms: credit,
  headline: 'Spring Prompt compares analyses in pairs. Models run once per task on OpenRouter at the default reasoning effort. The judges are ' + judge + '.',
  chart: {
    title: 'Analysis rating against cost',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Analysis rating', better: 'higher' },
    note: 'Each point shows a model’s pairwise analysis rating and its cost per task in US dollars.',
  },
  stats,
  async fetch() {
    const data = await fetchJson<{ release: string }>(feed);
    const rows = surveyRows(data, await fetchText(all));
    board.terms = credit + '. Source release ' + data.release + '.';
    return rows;
  },
};
export default board;
