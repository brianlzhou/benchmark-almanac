import { createHash } from 'node:crypto';
import { fetchJson } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';

const feed = 'https://labs.ramp.com/physics-runs/combined-104/results.json';
const limits = Array.from({ length: 10 }, (_, i) => i + 1);
type Resolve = (model: string) => string | undefined;
type Usage = [number | null, number, number];
type Setting = {
  model: string; thinking: string; timedOut: number; usage: Usage[];
  failedRunMean?: { missing: number; samples: number; dollars: number; tokens: number };
};
type Level = { level: string; wins: { setting: number; attempt: number }[] };
const nonnegative = (v: number) => Number.isFinite(v) && v >= 0;
const count = (v: number) => Number.isSafeInteger(v) && v >= 0;
const digest = (ids: string[]) => createHash('sha256').update(ids.join('|')).digest('hex');

// Each win points into settings by zero-based position. A level without a win
// still counts toward the denominator for every setting and every attempt limit.
export function rampWins(levels: Level[], size: number): number[][] {
  const names = new Set<string>();
  const totals = Array.from({ length: size }, () => limits.map(() => 0));
  for (const level of levels) {
    if (!level || typeof level.level !== 'string' || !level.level || names.has(level.level) || !Array.isArray(level.wins))
      throw new Error('Missing or duplicate Ramp Physics level');
    names.add(level.level);
    const seen = new Set<number>();
    for (const win of level.wins) {
      if (!win || !count(win.setting) || win.setting >= size || !limits.includes(win.attempt) || seen.has(win.setting))
        throw new Error('Invalid or duplicate Ramp Physics win');
      seen.add(win.setting);
      for (let i = win.attempt - 1; i < limits.length; i++) totals[win.setting][i]++;
    }
  }
  return totals;
}

export function readRampPhysics(input: unknown, retrieved: string, resolve: Resolve = () => undefined) {
  const { settings, levels } = input as { settings: Setting[]; levels: Level[] };
  if (!Array.isArray(settings) || settings.length !== 120 || !Array.isArray(levels) || levels.length !== 104 ||
      settings.some(s => !s || !/^[a-z0-9.-]+$/.test(s.model) || !/^[a-z]+$/.test(s.thinking)))
    throw new Error('Ramp Physics coverage changed');
  const totals = rampWins(levels, settings.length);
  // Six efforts each for Opus 5.6 and Sonnet 5.6 join the same 108 settings.
  // A reordered index would attribute sparse wins to a different participant.
  if (digest(settings.map(s => s.model + '|' + s.thinking)) !== '8308caf29234ee6349ad93aee36b853d2e7481cb8f99293760071a92833124c4' ||
      digest(levels.map(l => l.level).sort()) !== '51841a1f381c6dfff4aeb37d6509e8817c1a1f45c3b9f6ceafe9ecde273e258f' ||
      totals.reduce((n, wins) => n + wins[9], 0) < 5598) throw new Error('Ramp Physics roster or win coverage changed');
  const source = { source: feed, retrieved };
  const wins: MeasureTable = {
    ...source, key: 'wins-by-attempt', title: 'Levels solved by attempt limit',
    locator: 'levels[].wins, joined to settings by zero-based index',
    condition: 'Ramp counts a win once, at the first successful simulation. Each column uses the same 104 levels.',
    columns: limits.map(k => ({ name: 'Wins by attempt ' + k, definition: 'Levels solved on or before attempt ' + k + '.',
      unit: 'count', better: 'higher', kind: 'score' })), rows: [],
  };
  const budgets: MeasureTable = {
    ...source, key: 'usage-by-attempt', title: 'Mean cost and tokens per level',
    locator: 'settings[].usage, first two values at each limit from 1 through 10',
    condition: 'Ramp reports mean usage per level through each attempt limit. It gives no dollar amounts for GPT-Ada.',
    note: 'These are the published means. Ramp flags gaps in usage records for some settings.',
    columns: limits.flatMap(k => [
      { name: 'Cost at ' + k, definition: 'Mean US dollars per level through attempt ' + k + '.', unit: 'usd', better: 'lower', kind: 'stat' },
      { name: 'Tokens at ' + k, definition: 'Mean tokens per level through attempt ' + k + '.', unit: 'tokens', better: 'lower', kind: 'stat' },
    ]), rows: [],
  };
  const coverage: MeasureTable = {
    ...source, key: 'run-coverage', title: 'Timeouts and usage coverage',
    locator: 'settings[].timedOut, third usage value and optional failedRunMean fields',
    condition: 'The usage gap count stays constant across limits. When Ramp supplies a failed-run mean, its missing count matches the usage gap count.',
    note: 'The sample count belongs to the failed-run mean. It can exceed the number of levels. Blank cells indicate absent fields.',
    columns: [
      { name: 'Timeouts', definition: 'Runs that reached the time limit.', unit: 'count', better: 'lower', kind: 'stat' },
      { name: 'Usage gap count', definition: 'Third value of the usage tuple.', unit: 'count', better: null, kind: 'stat' },
      { name: 'Missing', definition: 'Missing count in the failed-run summary.', unit: 'count', better: null, kind: 'stat' },
      { name: 'Samples', definition: 'Sample count in the failed-run summary.', unit: 'count', better: null, kind: 'stat' },
      { name: 'Mean dollars', definition: 'Mean US dollars in the failed-run summary.', unit: 'usd', better: null, kind: 'stat' },
      { name: 'Mean tokens', definition: 'Mean tokens in the failed-run summary.', unit: 'tokens', better: null, kind: 'stat' },
    ], rows: [],
  };
  const rows = settings.map(({ model, thinking, timedOut, usage, failedRunMean: f }, i): LeaderboardRow => {
    const values = totals[i];
    if (!count(timedOut) || timedOut + values[9] > levels.length || !Array.isArray(usage) || usage.length !== limits.length)
      throw new Error('Invalid Ramp Physics coverage or timeouts');
    usage.forEach((entry, j) => {
      if (!Array.isArray(entry) || entry.length !== 3) throw new Error('Invalid Ramp Physics usage tuple');
      const [cost, tokens, gaps] = entry;
      if ((model === 'gpt-ada' ? cost !== null : cost === null || !nonnegative(cost) || cost === 0) ||
          !nonnegative(tokens) || !count(gaps) || gaps !== usage[0][2] ||
          (j && (tokens < usage[j - 1][1] || (cost !== null && cost < usage[j - 1][0]!))))
        throw new Error('Invalid Ramp Physics cost, tokens or gap count');
    });
    const [cost, meanTokens, gaps] = usage[9];
    if (f !== undefined ? !f || !count(f.samples) || !f.samples || f.missing !== gaps ||
        !nonnegative(f.dollars) || !nonnegative(f.tokens) : gaps !== 0 && !(model === 'helium' && thinking === 'minimal' && gaps === 1))
      throw new Error('Invalid Ramp Physics failed-run summary');
    const setting = 'Thinking: ' + thinking;
    const id = resolve(model);
    const identity = { label: model, setting, ...(id ? { model: id } : {}) };
    wins.rows.push({ ...identity, values });
    budgets.rows.push({ ...identity, values: usage.flatMap(([dollars, tokens]) => [dollars, tokens]) });
    coverage.rows.push({ ...identity, values: [timedOut, gaps, f?.missing ?? null, f?.samples ?? null, f?.dollars ?? null, f?.tokens ?? null] });
    const rates = limits.slice(0, 9).map(k => ['win' + k, 100 * values[k - 1] / levels.length]);
    return { model, setting, score: 100 * values[9] / levels.length, preserveSourceNumbers: true,
      ...(cost === null ? {} : { cost, preserveCostPrecision: true }), metrics: { ...Object.fromEntries(rates), wins: values[9], timedOut, meanTokens } };
  });
  return { rows, tables: { 'ramp-physics': [wins, budgets, coverage] } };
}

const board: Leaderboard = {
  benchmark: 'ramp-physics', url: 'https://labs.ramp.com/physics', feed,
  terms: 'Ramp Labs publishes aggregate results alongside its article. The reader excludes replay assets. https://ramp.com/legal/ramp-labs-terms',
  headline: 'Win@10 is the percentage of 104 levels solved within ten simulation attempts at one reasoning setting. Ramp also caps runs at 120 model requests or 30 minutes.',
  stats: {
    ...Object.fromEntries(limits.slice(0, 9).map(k => ['win' + k, {
      name: 'Win@' + k, unit: '%', better: 'higher', note: 'Percentage of all 104 levels solved by attempt ' + k + '.',
    } as const])),
    wins: { name: 'Levels solved', unit: 'count', better: 'higher' },
    timedOut: { name: 'Timeouts', unit: 'count', better: 'lower' },
    meanTokens: { name: 'Mean tokens per level', unit: 'tokens', better: 'lower', note: 'Ramp reports mean usage through the ten-attempt limit.' },
  },
  async fetchWithTables(resolve, retrieved) { return readRampPhysics(await fetchJson<unknown>(feed), retrieved, resolve); },
  async fetch() { return readRampPhysics(await fetchJson<unknown>(feed), new Date().toISOString().slice(0, 10)).rows; },
};
export default board;
