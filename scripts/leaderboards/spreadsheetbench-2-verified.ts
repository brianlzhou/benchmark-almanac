// SpreadsheetBench 2 Verified: the 247-task revised release of SpreadsheetBench 2 (99 Debugging, 67 Financial
// model, 81 Template), announced on 2026-12-03 by Renmin University of China with LingFin, Ant Group and
// Aptura AI. It is its own test, not v2 full (321 tasks) and not v1: 24 Visualization tasks were dropped, 4
// invalid tasks removed, 46 tasks that three small models solved 12 times out of 12 screened out, and the
// grader and run environment were rebuilt. Scores are not comparable with spreadsheetbench-2.
//
// The leaderboard page reads four files. data/leaderboards.json is the edition catalog, which names the
// edition's task counts, its three categories and the notes that define the cost and before/after columns.
// data/leaderboard-v2-verified.json holds the makers' own mini-swe-agent runs, and
// data/leaderboard-v2-verified-additional.json holds the other Excel workbook runs.
// data/leaderboard-v2-verified-sheets.json lists the current Google Sheets comparisons. The authors
// moved three models off that comparison on December 22. Keep those measurements under their own
// source from the December 18 revision. Excel and Sheets use different calculation engines.
// https://github.com/spreadsheetbench/spreadsheetbench.github.io/commit/de71ccc06393cb14c40105ee2592c37e751ecce1
//
// mini-swe-agent is the board's own way of running a model, so it is the reference harness and its rows count
// as the model's own score. Claude Code, Codex, Antigravity, Gemini Agent, MiMo Code and Mistral Vibe are
// products built around the model, so `harnesses: 'system'` keeps them as their own entries.
//
// Fields the feeds publish that this importer deliberately does not map:
//   organization, url  The maker of the model and its announcement page, drawn as the row's icon and byline.
//                      Neither is the submitter, the agent's maker or a link to this run's logs, so neither
//                      becomes `submitter`, `agentOrg` or `link`. Every run on this board is the board's own.
//   release_date       When the model shipped, not when the run was made. The site already dates models.
//   provider           The inference provider for some product runs ("OpenRouter"). The leaderboard
//                      itself never reads it, and it is not a way of running the whole benchmark.
//   run, run_number    An internal run id and index on one partner run, not a model, a team or a trial count.
//   addon              Checked against the Google Sheets scaffold name. It describes the product type.
//   tasks              Repeats the edition's 247. Checked, not stored.
// The feed's `verified` flag is kept. It marks the 18 runs the makers redid for the December 2026 release,
// and the V2 Verified view does not draw it, so a run without it is not a run the board calls unverified.
// output_tokens_per_task and minutes_per_task are kept as stats rather than as the row's `tokens` column,
// because minutes_per_task reproduces the article's "Median minutes" column exactly and these fields are
// therefore not stated to be means. `cost` is safe: the board defines cost_per_task as a mean per task.
//
// The fetch fails closed on edition drift (a renamed file, a changed category, a changed task count, a
// changed definition of the cost or before/after columns), on structural drift (any key these feeds have
// never published, a lost category, a non-mini-swe-agent row in the baseline file) and on partial results
// (a short or empty feed). It also checks the board against itself: every score must be the published pass
// count over the task count, every category score the category count over the category tasks, and every
// nested before/after score must round to the category score the same row publishes.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const SITE = 'https://spreadsheetbench.github.io';
const PAGE = `${SITE}/leaderboard/?dataset=v2-verified`;
const CATALOG = `${SITE}/data/leaderboards.json`;
const BASELINE_FILE = 'leaderboard-v2-verified.json';
const ADDITIONAL_FILE = 'leaderboard-v2-verified-additional.json';
const SHEETS_FILE = 'leaderboard-v2-verified-sheets.json';
const dataUrl = (file: string) => `${SITE}/data/${file}`;

const SHEETS_REVISION = '1a255087d39c9d57157c220a212be49264b6c8ae';
const REPOSITORY = 'spreadsheetbench/spreadsheetbench.github.io';
const EARLIER_SHEETS = `https://raw.githubusercontent.com/${REPOSITORY}/${SHEETS_REVISION}/data/${SHEETS_FILE}`;
const ARCHIVED_SHEETS = ['HY4', 'HY4 Flash', 'Ergo 1.0'];
const NO_MEDIUM = ['Kimi K3.1 Pro', 'DeepSeek V4.1 Flash-1017', 'DeepSeek V4.1 Flash-1214', 'GLM 5.3 Flash', 'Qwen4-35B-A3B'];
const NO_MEDIUM_NOTE = 'No medium reasoning level: ran at high.';

const EDITION = 'v2-verified';
const EDITION_LABEL = 'V2 Verified';
const TASKS = 247;
const CATEGORIES = ['Debugging', 'Financial model', 'Template'] as const;
type Category = (typeof CATEGORIES)[number];
const CATEGORY_TASKS: Record<Category, number> = { Debugging: 99, 'Financial model': 67, Template: 81 };
const FIXED_EFFORT_MODELS = ['MiMo V2.6 Flash'];
/** The efforts the board offers as a reasoning-effort filter. Any other effort belongs to a fixed-effort model. */
const EFFORT_LEVELS = new Set(['low', 'medium', 'high', 'xhigh', 'max']);
const REFERENCE_HARNESS = 'mini-swe-agent';
// The December 22 Excel release and the complete December 18 Sheets roster.
const MIN_BASELINE = 31;
const MIN_ADDITIONAL = 43;
const MIN_SHEETS = 32;
const SHEETS_ADDONS = new Set(['Gemini Agent', 'Claude add-on', 'ChatGPT add-on']);
const SHEETS_AGENTS = new Set(['Antigravity', 'Claude Code', 'Codex']);

/** The board's own definitions of the columns this importer maps. A changed definition stops the sync. */
const CHART_NOTES = {
  cost: 'Mean API cost per task in USD, calculated at list prices for the full mini-swe-agent runs.',
  comparison:
    'Pass rates on the same 247 tasks. Original runs allowed 50 model calls. The Verified scores show the same run at 50 calls and at completion without a call limit. Gain is measured at the same 50-call budget.',
  taskLimits: 'The mini-swe-agent runs allow 3 hours per task with no limit on model calls.',
} as const;

const EDITION_KEYS = new Set([
  'id', 'label', 'tasks', 'file', 'additionalFile', 'sheetsFile', 'fixedEffortModels', 'description', 'reference',
  'referenceLabel', 'categories', 'chartNotes', 'harnessNotes', 'categoryTasks', 'noMediumModels', 'noMediumNote',
]);
const BASELINE_KEYS = new Set([
  'model', 'scaffold', 'organization', 'url', 'verified', 'score', 'date', 'effort', 'subscores', 'modification',
  'regression', 'cost_per_task', 'minutes_per_task', 'output_tokens_per_task', 'calls_per_task',
  'tool_calls_per_task', 'failed_commands_per_task', 'nonzero_exits_per_task', 'release_date', 'original_score',
  'score_at_50_calls', 'before_after_by_category', 'outcomes', 'passed', 'passed_by_category',
]);
const ADDITIONAL_KEYS = new Set([
  'model', 'scaffold', 'effort', 'provider', 'score', 'subscores', 'passed', 'passed_by_category', 'run',
  'run_number', 'date', 'tasks', 'at_50_passed', 'score_at_50_calls', 'trials_past_50_calls', 'modification',
  'regression', 'total_cost_usd', 'minutes_per_task', 'median_calls', 'input_tokens', 'cached_input_tokens',
  'output_tokens', 'total_tokens', 'cost_tasks_reported', 'median_duration_minutes', 'median_agent_steps',
  'outcomes', 'output_token_tasks_reported', 'comparison_baseline',
]);
const SHEETS_KEYS = new Set([
  'model', 'scaffold', 'organization', 'effort', 'addon', 'score', 'subscores', 'passed', 'passed_by_category',
  'cost_per_task', 'minutes_per_task',
]);
/** The five ways a run ends, by the key the feeds use, with the metric key each becomes. */
const OUTCOME_KEYS = {
  passed: 'passed',
  failed_regression_only: 'failedRegressionOnly',
  failed_modification_90_plus: 'failedModification90Plus',
  failed_modification_50_to_90: 'failedModification50To90',
  failed_modification_below_50: 'failedModificationBelow50',
} as const;
const BEFORE_AFTER_KEYS = ['original_score', 'score_at_50_calls', 'score'] as const;
const BASELINE_COMPARISON_KEYS = ['passed', 'total_cost_usd'] as const;

const partKey = (c: Category) => c;
const categoryStat = (c: Category, suffix: string) => `${c} ${suffix}`;

const parts: Record<string, BoardPart> = Object.fromEntries(
  CATEGORIES.map((c) => [
    partKey(c),
    { name: c, group: 'Task category', note: `${CATEGORY_TASKS[c]} of the 247 tasks in the Verified release.` },
  ]),
);

const PERCENT = { unit: '%', better: 'higher' } as const;
const COUNT = { unit: 'count' } as const;

/** Every measure these feeds can carry. `fetch` keeps the ones a row holds, as the site lists only those. */
const ALL_STATS: Record<string, BoardStat> = {
  modification: {
    name: 'Modification checks passed', ...PERCENT,
    note: 'The grader checks whether the agent made the edits the task asks for, inside the scored ranges.',
  },
  regression: {
    name: 'Regression checks passed', ...PERCENT,
    note: 'The grader checks whether the other cells in the scored ranges are preserved, and a task passes when at least 99.8 percent of them are.',
  },
  originalAt50: { name: 'Original release pass rate at 50 model calls', ...PERCENT, note: CHART_NOTES.comparison },
  verifiedAt50: { name: 'Verified pass rate at 50 model calls', ...PERCENT, note: CHART_NOTES.comparison },
  passed: { name: 'Tasks passed', ...COUNT, better: 'higher' },
  passedAt50: { name: 'Tasks passed at 50 model calls', ...COUNT, better: 'higher' },
  failedRegressionOnly: { name: 'Failed on the regression check alone', ...COUNT, better: 'lower' },
  failedModification90Plus: { name: 'Failed with 90 percent or more of the modification checks passed', ...COUNT, better: 'lower' },
  failedModification50To90: { name: 'Failed with 50 to 90 percent of the modification checks passed', ...COUNT, better: 'lower' },
  failedModificationBelow50: { name: 'Failed with under 50 percent of the modification checks passed', ...COUNT, better: 'lower' },
  callsPerTask: { name: 'Model calls per task', ...COUNT },
  toolCallsPerTask: { name: 'Tool calls per task', ...COUNT },
  failedCommandsPerTask: { name: 'Failed commands per task', ...COUNT, better: 'lower' },
  nonzeroExitsPerTask: { name: 'Commands that exited with an error, per task', ...COUNT, better: 'lower' },
  minutesPerTask: { name: 'Minutes per task', unit: 'minutes', better: 'lower' },
  outputTokensPerTask: { name: 'Output tokens per task', unit: 'tokens' },
  medianCalls: { name: 'Median model calls per task', ...COUNT },
  medianAgentSteps: { name: 'Median agent steps per task', ...COUNT },
  medianDurationMinutes: { name: 'Median minutes per task', unit: 'minutes', better: 'lower' },
  trialsPast50Calls: {
    name: 'Trials past 50 model calls', ...COUNT,
    note: 'Published for one partner run only, and the board does not say what it counts.',
  },
  meanCostPerTaskUsd: { name: 'Mean cost per task at list prices', unit: 'usd', better: 'lower', note: CHART_NOTES.cost },
  sheetsCostPerTaskUsd: {
    name: 'Google Sheets mean API cost per task', unit: 'usd', better: 'lower',
    note: 'The Google Sheets chart gives a mean API cost. Subscription add-ons without an API price omit it.',
  },
  totalCostUsd: {
    name: 'Reported run cost', unit: 'usd',
    note: 'The total can cover fewer than 247 tasks. See the task count for cost where available.',
  },
  costTasksReported: { name: 'Tasks the run cost covers', ...COUNT },
  outputTokenTasksReported: { name: 'Tasks the output token count covers', ...COUNT },
  inputTokens: { name: 'Reported input tokens', unit: 'tokens' },
  cachedInputTokens: { name: 'Reported cached input tokens', unit: 'tokens' },
  outputTokens: {
    name: 'Reported output tokens', unit: 'tokens',
    note: 'The total can cover fewer than 247 tasks. See the task count for output tokens where available.',
  },
  totalTokens: { name: 'Reported total tokens', unit: 'tokens' },
  baselinePassed: {
    name: 'Tasks passed by the same model on mini-swe-agent', ...COUNT, better: 'higher',
    note: 'The board publishes this baseline beside each product run. It is the board that picks the baseline, and it need not match the mini-swe-agent row above.',
  },
  baselineTotalCostUsd: {
    name: 'Cost of the same model on mini-swe-agent', unit: 'usd', better: 'lower',
    note: 'The run cost of the baseline the board publishes beside each product run.',
  },
  ...Object.fromEntries(
    CATEGORIES.flatMap((c) => [
      [categoryStat(c, 'passed'), { name: `${c} tasks passed`, ...COUNT, better: 'higher' as const }],
      [categoryStat(c, 'originalAt50'), { name: `${c} on the original release at 50 model calls`, ...PERCENT, note: CHART_NOTES.comparison }],
      [categoryStat(c, 'verifiedAt50'), { name: `${c} at 50 model calls`, ...PERCENT, note: CHART_NOTES.comparison }],
      [categoryStat(c, 'verifiedNoLimit'), { name: `${c} with no call limit`, ...PERCENT, note: 'The same score as the category column, at the digits the board publishes here.' }],
    ]),
  ),
};

interface Edition {
  id: string;
  label: string;
  tasks: number;
  file: string;
  additionalFile?: string;
  sheetsFile?: string;
  fixedEffortModels?: string[];
  noMediumModels?: string[];
  noMediumNote?: string;
  categories: Record<string, string>;
  categoryTasks?: Record<string, number>;
  chartNotes?: Record<string, string>;
}
type Json = Record<string, unknown>;

function fail(why: string): never {
  throw new Error(`SpreadsheetBench 2 Verified: ${why}`);
}

function onlyKnownKeys(value: unknown, known: Set<string>, at: string): Json {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(`${at} is not an object`);
  const extra = Object.keys(value as Json).filter((k) => !known.has(k));
  if (extra.length) fail(`${at} has unpublished fields ${extra.join(', ')}`);
  return value as Json;
}

function text(value: unknown, at: string): string {
  if (typeof value !== 'string' || !value.trim()) fail(`${at} is missing`);
  return (value as string).trim();
}

interface NumberRules {
  min?: number;
  max?: number;
  integer?: boolean;
}

function num(value: unknown, at: string, rules: NumberRules = {}): number {
  const { min = -Infinity, max = Infinity, integer = false } = rules;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) fail(`${at} is not a number in range`);
  if (integer && !Number.isInteger(value)) fail(`${at} is not a whole number`);
  return value;
}

/** A field the feeds leave out or publish as null stays missing. Anything else must be a valid number. */
function maybeNum(value: unknown, at: string, rules: NumberRules = {}): number | undefined {
  return value === undefined || value === null ? undefined : num(value, at, rules);
}

const percentRules: NumberRules = { min: 0, max: 100 };
const countRules: NumberRules = { min: 0, max: TASKS, integer: true };

function put(metrics: Record<string, number>, key: string, value: number | undefined) {
  if (value !== undefined) metrics[key] = value;
}

/** A published score must be the published pass count over the task count, at the board's two decimals. */
function agrees(score: number, passed: number, total: number): boolean {
  return Math.abs(score - (100 * passed) / total) <= 0.006;
}

/** Check the edition catalog. Nothing is read from it: it decides whether this read may go ahead. */
function readEdition(catalog: unknown): void {
  if (!Array.isArray(catalog) || !catalog.length) fail('the edition catalog is empty');
  const found = catalog.filter((e) => (e as Json)?.id === EDITION);
  if (found.length !== 1) fail(`the catalog lists ${found.length} ${EDITION} editions`);
  const raw = onlyKnownKeys(found[0], EDITION_KEYS, 'the edition');
  const edition = raw as unknown as Edition;
  if (edition.label !== EDITION_LABEL) fail(`the edition is now labeled ${edition.label}`);
  if (edition.tasks !== TASKS) fail(`the edition now has ${edition.tasks} tasks`);
  if (edition.file !== BASELINE_FILE || edition.additionalFile !== ADDITIONAL_FILE || edition.sheetsFile !== SHEETS_FILE) fail('the edition reads different files');
  const categories = onlyKnownKeys(edition.categories, new Set(CATEGORIES), 'the edition categories');
  for (const c of CATEGORIES) if (categories[c] !== c) fail(`category ${c} is now labeled ${String(categories[c])}`);
  const counts = onlyKnownKeys(edition.categoryTasks, new Set(CATEGORIES), 'the edition category tasks');
  let total = 0;
  for (const c of CATEGORIES) {
    if (counts[c] !== CATEGORY_TASKS[c]) fail(`category ${c} now has ${String(counts[c])} tasks`);
    total += CATEGORY_TASKS[c];
  }
  if (total !== TASKS) fail('the category tasks do not add up to the edition');
  // The site keeps these in its medium batch, but labels both Excel and Sheets runs high†.
  const models = edition.noMediumModels;
  if (!Array.isArray(models) || models.length !== NO_MEDIUM.length || !NO_MEDIUM.every(m => models.includes(m))
    || edition.noMediumNote !== NO_MEDIUM_NOTE) fail('the medium-effort exceptions changed');
  const fixed = edition.fixedEffortModels ?? [];
  if (fixed.length !== FIXED_EFFORT_MODELS.length || !FIXED_EFFORT_MODELS.every((m) => fixed.includes(m)))
    fail(`the fixed-effort models are now ${fixed.join(', ') || 'none'}`);
  for (const [key, note] of Object.entries(CHART_NOTES))
    if (edition.chartNotes?.[key] !== note) fail(`the board's ${key} note changed`);
}

/** The three category scores, and the category counts when the row publishes them. */
function categoryMetrics(entry: Json, metrics: Record<string, number>, at: string): void {
  const subscores = onlyKnownKeys(entry.subscores, new Set(CATEGORIES), `${at} subscores`);
  for (const c of CATEGORIES) metrics[partKey(c)] = num(subscores[c], `${at} ${c}`, percentRules);
  if (entry.passed_by_category === undefined) return;
  const passedBy = onlyKnownKeys(entry.passed_by_category, new Set(CATEGORIES), `${at} passed by category`);
  for (const c of CATEGORIES) {
    const passed = num(passedBy[c], `${at} ${c} passed`, { min: 0, max: CATEGORY_TASKS[c], integer: true });
    if (!agrees(metrics[partKey(c)], passed, CATEGORY_TASKS[c])) fail(`${at} ${c} score does not match its pass count`);
    metrics[categoryStat(c, 'passed')] = passed;
  }
}

/** The run's outcome counts, which must cover every task exactly once. */
function outcomeMetrics(entry: Json, metrics: Record<string, number>, at: string): number | undefined {
  if (entry.outcomes === undefined) return undefined;
  const outcomes = onlyKnownKeys(entry.outcomes, new Set(Object.keys(OUTCOME_KEYS)), `${at} outcomes`);
  let total = 0;
  for (const [field, key] of Object.entries(OUTCOME_KEYS)) {
    const value = num(outcomes[field], `${at} ${field}`, countRules);
    metrics[key] = value;
    total += value;
  }
  if (total !== TASKS) fail(`${at} outcomes cover ${total} of the ${TASKS} tasks`);
  return metrics.passed;
}

/** The pass count a row publishes, from either of the two fields that carry it. */
function passedCount(entry: Json, metrics: Record<string, number>, at: string): number | undefined {
  const fromOutcomes = outcomeMetrics(entry, metrics, at);
  const direct = maybeNum(entry.passed, `${at} passed`, countRules);
  if (direct !== undefined && fromOutcomes !== undefined && direct !== fromOutcomes)
    fail(`${at} publishes two different pass counts`);
  const passed = direct ?? fromOutcomes;
  if (passed !== undefined) metrics.passed = passed;
  return passed;
}

function common(entry: Json, at: string): { row: LeaderboardRow; metrics: Record<string, number> } {
  const model = text(entry.model, `${at} model`);
  // Both files now use "Gemini agent". Keep the original Excel key for the identical product.
  const scaffold = text(entry.scaffold, `${at} harness`);
  const harness = scaffold === 'Gemini agent' ? 'Gemini Agent' : scaffold;
  const effort = text(entry.effort, `${at} effort`);
  if (!EFFORT_LEVELS.has(effort) && !FIXED_EFFORT_MODELS.includes(model))
    fail(`${at} runs at an unknown reasoning effort ${effort}`);
  const score = num(entry.score, `${at} score`, percentRules);
  const metrics: Record<string, number> = {};
  categoryMetrics(entry, metrics, at);
  const passed = passedCount(entry, metrics, at);
  if (entry.passed_by_category !== undefined &&
    CATEGORIES.reduce((n, c) => n + metrics[categoryStat(c, 'passed')], 0) !== passed)
    fail(at + ' total disagrees with the category pass counts');
  if (passed === undefined || !agrees(score, passed, TASKS)) fail(`${at} score does not match its pass count`);
  put(metrics, 'modification', maybeNum(entry.modification, `${at} modification`, percentRules));
  put(metrics, 'regression', maybeNum(entry.regression, `${at} regression`, percentRules));
  put(metrics, 'minutesPerTask', maybeNum(entry.minutes_per_task, `${at} minutes`, { min: 0 }));
  put(metrics, 'verifiedAt50', maybeNum(entry.score_at_50_calls, `${at} score at 50 calls`, percentRules));
  return { row: { model, score, harness, setting: effort }, metrics };
}

/** The makers' own mini-swe-agent runs, with the cost, trajectory and before/after columns. */
function baselineRows(feed: unknown): LeaderboardRow[] {
  if (!Array.isArray(feed) || feed.length < MIN_BASELINE) fail(`the mini-swe-agent feed has ${Array.isArray(feed) ? feed.length : 'no'} rows`);
  return feed.map((item, i) => {
    const at = `mini-swe-agent row ${i + 1}`;
    const entry = onlyKnownKeys(item, BASELINE_KEYS, at);
    const { row, metrics } = common(entry, at);
    if (row.harness !== REFERENCE_HARNESS) fail(`${at} runs on ${row.harness}, not ${REFERENCE_HARNESS}`);
    put(metrics, 'callsPerTask', maybeNum(entry.calls_per_task, `${at} calls`, { min: 0 }));
    put(metrics, 'toolCallsPerTask', maybeNum(entry.tool_calls_per_task, `${at} tool calls`, { min: 0 }));
    put(metrics, 'failedCommandsPerTask', maybeNum(entry.failed_commands_per_task, `${at} failed commands`, { min: 0 }));
    put(metrics, 'nonzeroExitsPerTask', maybeNum(entry.nonzero_exits_per_task, `${at} nonzero exits`, { min: 0 }));
    put(metrics, 'outputTokensPerTask', maybeNum(entry.output_tokens_per_task, `${at} output tokens`, { min: 0 }));
    put(metrics, 'originalAt50', maybeNum(entry.original_score, `${at} original score`, percentRules));
    if (entry.before_after_by_category !== undefined && entry.before_after_by_category !== null) {
      const byCategory = onlyKnownKeys(entry.before_after_by_category, new Set(CATEGORIES), `${at} before and after`);
      for (const c of CATEGORIES) {
        const split = onlyKnownKeys(byCategory[c], new Set(BEFORE_AFTER_KEYS), `${at} ${c} before and after`);
        const atCategory = `${at} ${c}`;
        put(metrics, categoryStat(c, 'originalAt50'), maybeNum(split.original_score, `${atCategory} original score`, percentRules));
        put(metrics, categoryStat(c, 'verifiedAt50'), maybeNum(split.score_at_50_calls, `${atCategory} score at 50 calls`, percentRules));
        const full = maybeNum(split.score, `${atCategory} score`, percentRules);
        if (full !== undefined && Math.abs(Math.round(full * 100) / 100 - metrics[partKey(c)]) > 1e-9)
          fail(`${atCategory} before and after disagrees with the category score`);
        put(metrics, categoryStat(c, 'verifiedNoLimit'), full);
      }
    }
    const cost = maybeNum(entry.cost_per_task, `${at} cost`, { min: 0 });
    // The common cost column rounds to four significant digits. Keep the published precision as well.
    put(metrics, 'meanCostPerTaskUsd', cost);
    if (entry.date !== undefined) row.date = date(entry.date, `${at} date`);
    if (entry.verified !== undefined) row.verified = flag(entry.verified, `${at} verified`);
    // The maker's name, its announcement page and the model's release day are checked and then dropped: none
    // of them describes this run. An empty url is how the board says it has no page for the maker.
    if (entry.url !== undefined && typeof entry.url !== 'string') fail(`${at} url is not text`);
    if (entry.organization !== undefined) text(entry.organization, `${at} organization`);
    if (entry.release_date !== undefined && entry.release_date !== null) date(entry.release_date, `${at} release date`);
    return { ...row, ...(cost !== undefined ? { cost } : {}), metrics };
  });
}

/** The runs made inside agent products, with whole-run cost, token and baseline columns. */
function additionalRows(feed: unknown): LeaderboardRow[] {
  if (!Array.isArray(feed) || feed.length < MIN_ADDITIONAL) fail(`the product feed has ${Array.isArray(feed) ? feed.length : 'no'} rows`);
  return feed.map((item, i) => {
    const at = `product row ${i + 1}`;
    const entry = onlyKnownKeys(item, ADDITIONAL_KEYS, at);
    const { row, metrics } = common(entry, at);
    // The authors retain both HY4 high runs. Only the former medium entry carries this run date.
    if (entry.date !== undefined) {
      if (row.model !== 'HY4' || row.harness !== 'Claude Code' || row.setting !== 'high' ||
          entry.date !== '2026-12-03') fail(at + ' unexpected dated product run');
      row.date = entry.date;
      row.setting = 'high · ' + row.date;
    }
    if (entry.tasks !== undefined && entry.tasks !== TASKS) fail(`${at} ran ${String(entry.tasks)} tasks`);
    if (entry.provider !== undefined) text(entry.provider, `${at} provider`);
    if (entry.run !== undefined) text(entry.run, `${at} run`);
    if (entry.run_number !== undefined) num(entry.run_number, `${at} run number`, { min: 1, integer: true });
    const passedAt50 = maybeNum(entry.at_50_passed, `${at} passed at 50 calls`, countRules);
    if (passedAt50 !== undefined) {
      if (metrics.verifiedAt50 !== undefined && !agrees(metrics.verifiedAt50, passedAt50, TASKS))
        fail(`${at} score at 50 calls does not match its pass count`);
      metrics.passedAt50 = passedAt50;
    }
    put(metrics, 'trialsPast50Calls', maybeNum(entry.trials_past_50_calls, `${at} trials past 50 calls`, { min: 0, integer: true }));
    put(metrics, 'totalCostUsd', maybeNum(entry.total_cost_usd, `${at} run cost`, { min: 0 }));
    put(metrics, 'costTasksReported', maybeNum(entry.cost_tasks_reported, `${at} cost tasks`, countRules));
    put(metrics, 'outputTokenTasksReported', maybeNum(entry.output_token_tasks_reported, `${at} output token tasks`, countRules));
    put(metrics, 'medianCalls', maybeNum(entry.median_calls, `${at} median calls`, { min: 0, integer: true }));
    put(metrics, 'medianAgentSteps', maybeNum(entry.median_agent_steps, `${at} median steps`, { min: 0, integer: true }));
    put(metrics, 'medianDurationMinutes', maybeNum(entry.median_duration_minutes, `${at} median minutes`, { min: 0 }));
    put(metrics, 'inputTokens', maybeNum(entry.input_tokens, `${at} input tokens`, { min: 0 }));
    put(metrics, 'cachedInputTokens', maybeNum(entry.cached_input_tokens, `${at} cached input tokens`, { min: 0 }));
    put(metrics, 'outputTokens', maybeNum(entry.output_tokens, `${at} output tokens`, { min: 0 }));
    put(metrics, 'totalTokens', maybeNum(entry.total_tokens, `${at} total tokens`, { min: 0 }));
    if (entry.comparison_baseline !== undefined && entry.comparison_baseline !== null) {
      const base = onlyKnownKeys(entry.comparison_baseline, new Set(BASELINE_COMPARISON_KEYS), `${at} baseline`);
      put(metrics, 'baselinePassed', maybeNum(base.passed, `${at} baseline passed`, countRules));
      put(metrics, 'baselineTotalCostUsd', maybeNum(base.total_cost_usd, `${at} baseline cost`, { min: 0 }));
    }
    if (row.harness === REFERENCE_HARNESS) fail(`${at} is a ${REFERENCE_HARNESS} run in the product feed`);
    return { ...row, metrics };
  });
}

/** The Google Sheets board uses the same 247 tasks, a different grader and four-decimal percentages. */
function sheetsRows(feed: unknown): LeaderboardRow[] {
  if (!Array.isArray(feed) || feed.length < MIN_SHEETS) fail('the Google Sheets feed is short');
  return feed.map((item, i) => {
    const at = 'Google Sheets row ' + (i + 1);
    const entry = onlyKnownKeys(item, SHEETS_KEYS, at);
    const { row, metrics } = common(entry, at);
    text(entry.organization, at + ' organization');
    const harness = row.harness!;
    const addon = SHEETS_ADDONS.has(harness);
    if (row.setting !== 'medium' || !(addon || SHEETS_AGENTS.has(harness)) ||
        entry.addon !== (addon ? true : undefined)) fail(at + ' changed product or effort');
    if (!(metrics.minutesPerTask > 0)) fail(at + ' missing duration');
    const subscription = addon && harness !== 'Gemini Agent';
    if (subscription !== (entry.cost_per_task === undefined)) fail(at + ' changed API pricing');
    const cost = subscription ? undefined : num(entry.cost_per_task, at + ' cost', { min: 0 });
    put(metrics, 'sheetsCostPerTaskUsd', cost);
    const rounded = (passed: number, count: number) => Math.round(passed * 1_000_000 / count) / 10_000;
    if (row.score !== rounded(metrics.passed, TASKS) || CATEGORIES.some(c =>
        metrics[partKey(c)] !== rounded(metrics[categoryStat(c, 'passed')], CATEGORY_TASKS[c]))) {
      fail(at + ' changed four-decimal pass rates');
    }
    return { ...row, setting: 'medium · Google Sheets', metrics, preserveScorePrecision: true,
      ...(cost === undefined ? {} : { cost, preserveCostPrecision: true as const }) };
  });
}

/** A day, or the month the leaderboard page also accepts (its date column formats a seven-character value). */
function date(value: unknown, at: string): string {
  const day = text(value, at);
  if (!/^\d{4}-\d\d(-\d\d)?$/.test(day)) fail(`${at} is not a day or a month`);
  const full = day.length === 7 ? `${day}-01` : day;
  const parsed = new Date(`${full}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== full) fail(`${at} is not a real day`);
  return day;
}

function flag(value: unknown, at: string): boolean {
  if (typeof value !== 'boolean') fail(`${at} is not true or false`);
  return value;
}

// The prior Sheets release is an independent source. Accept exactly the three documented
// removals, with all other archived configurations still present in the current feed.
function bothSheetsReleases(live: unknown, archive: unknown): LeaderboardRow[] {
  if (!Array.isArray(archive) || archive.length !== MIN_SHEETS) fail('the earlier Google Sheets roster changed');
  const previous = sheetsRows(archive);
  if (!Array.isArray(live) || live.length + ARCHIVED_SHEETS.length < MIN_SHEETS) fail('the Google Sheets feed is short');
  const key = (r: LeaderboardRow) => JSON.stringify([r.model, r.harness, r.setting]);
  if (new Set(previous.map(key)).size !== previous.length) fail('duplicate archived Google Sheets run');
  const removed = archive.filter(e => ARCHIVED_SHEETS.includes(e.model) && e.scaffold === 'Claude Code');
  if (removed.length !== ARCHIVED_SHEETS.length || !ARCHIVED_SHEETS.every(m => removed.some(e => e.model === m)))
    fail('the three archived Google Sheets runs changed');
  const combined = sheetsRows([...live, ...removed]);
  const indexed = new Map(combined.map(r => [key(r), r]));
  if (indexed.size !== combined.length) fail('Google Sheets configuration published twice');
  for (const old of previous) {
    const current = indexed.get(key(old));
    if (!current || JSON.stringify(current) !== JSON.stringify(old)) fail(old.model + ' changed or lost a Google Sheets run');
  }
  for (const row of combined.slice(live.length)) row.source = 'sheetsDecember18';
  return combined;
}

function annotateEfforts(products: LeaderboardRow[], sheets: LeaderboardRow[]) {
  for (const [rows, suffix] of [[products, ''], [sheets, ' · Google Sheets']] as const) {
    for (const model of NO_MEDIUM) {
      const affected = rows.filter(r => r.model === model && r.setting === 'medium' + suffix);
      if (!affected.some(r => r.harness === 'Claude Code')) fail(model + ' missing annotated medium run' + suffix);
      // A genuine high run can also exist for this model and harness.
      for (const row of affected) row.setting = 'high (medium requested)' + suffix;
    }
  }
  const revised = [
    ['HY4', 'Claude Code', 'high'], ['HY4', 'Claude Code', 'high · 2026-12-03'],
    ['HY4 Flash', 'Claude Code', 'high'], ['Ergo 1.0', 'Claude Code', 'max'],
    ['Mistral Large 4.0', 'Mistral Vibe', 'high'],
  ];
  for (const [model, harness, setting] of revised) {
    const matches = products.filter(r => r.model === model && r.harness === harness);
    if (!matches.some(r => r.setting === setting) || matches.some(r => r.setting === 'medium'))
      fail(model + ' changed the revised Excel effort');
  }
}

/** Every published configuration, from the current edition and the named Sheets archive. */
export async function verifiedRows(
  read: <T>(url: string) => Promise<T> = (url) => fetchJson(url),
): Promise<LeaderboardRow[]> {
  readEdition(await read<unknown>(CATALOG));
  const [baseline, additional, sheets, archive] = await Promise.all([
    read<unknown>(dataUrl(BASELINE_FILE)),
    read<unknown>(dataUrl(ADDITIONAL_FILE)),
    read<unknown>(dataUrl(SHEETS_FILE)),
    read<unknown>(EARLIER_SHEETS),
  ]);
  const reference = baselineRows(baseline);
  if (reference.some(r => r.setting === 'medium' && NO_MEDIUM.includes(r.model))) fail('unexpected medium reference run');
  const products = additionalRows(additional);
  const google = bothSheetsReleases(sheets, archive);
  annotateEfforts(products, google);
  const rows = [...reference, ...products, ...google];
  const seen = new Set<string>();
  for (const r of rows) {
    const id = JSON.stringify([r.model, r.harness, r.setting]);
    if (seen.has(id)) fail(`${r.model} on ${r.harness} at ${r.setting} is published twice`);
    seen.add(id);
  }
  return rows;
}

const board: Leaderboard & { exactMetrics: readonly string[] } = {
  benchmark: 'spreadsheetbench-2-verified',
  url: PAGE,
  feed: dataUrl(BASELINE_FILE),
  terms:
    'JSON files that the SpreadsheetBench leaderboard page loads from its GitHub Pages site and offers as its own download. The page states no terms for reading them.',
  headline: 'Excel uses LibreOffice. Google Sheets uses its own engine. Some medium requests ran at high effort. Three archived Sheets runs retain their original effort labels.',
  sources: {
    sheetsDecember18: {
      name: 'SpreadsheetBench · Google Sheets archive (December 18, 2026)',
      // This is the snapshot day. The three runs already have earlier first-seen dates.
      url: `https://github.com/${REPOSITORY}/blob/${SHEETS_REVISION}/data/${SHEETS_FILE}`,
      feed: EARLIER_SHEETS,
      terms: 'The authors published these aggregate results in the public SpreadsheetBench website repository.',
    },
  },
  harnesses: 'system',
  reference: [REFERENCE_HARNESS],
  verified: "the leaderboard's own flag on its December 2026 re-evaluation runs",
  costPer: 'task',
  chart: {
    title: 'Efficiency and overall pass rate',
    x: { key: 'callsPerTask', label: 'Model calls per task', unit: 'calls' },
    y: { key: 'score', label: 'Overall pass rate', unit: '%', better: 'higher' },
    note: CHART_NOTES.taskLimits,
  },
  parts,
  stats: ALL_STATS,
  exactMetrics: [...Object.keys(parts), ...Object.keys(ALL_STATS)],
  async fetch() {
    const rows = await verifiedRows();
    // Some columns reach only a few runs, and at_50_passed is published today as a null on one run. The site
    // lists a measure when a row keeps it, so this read decides which of the measures above the board shows.
    const kept = new Set(rows.flatMap((r) => Object.keys(r.metrics ?? {})));
    board.stats = Object.fromEntries(Object.entries(ALL_STATS).filter(([key]) => kept.has(key)));
    board.exactMetrics = [...Object.keys(parts), ...Object.keys(board.stats)];
    return rows;
  },
};
export default board;
