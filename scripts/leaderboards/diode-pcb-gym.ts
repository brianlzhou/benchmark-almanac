// The public leaderboard covers 16 open boards. The private task chart, example boards
// and company-wide usage chart are different populations. Never rank them as full runs.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { nextFlight, tables, text } from '../lib/html.ts';
import { makeResolver } from '../lib/models.ts';
import { fetchText } from '../lib/util.ts';
import { preservePublishedResults } from '../lib/boards/preserve-published-results.ts';

const benchmark = 'diode-pcb-gym';
const feed = 'https://pcbgym.diode.computer/';
const metrics = ['score', 'easy', 'medium', 'hard'] as const;
const contextLabels = new Map([[272000, '272k'], [500000, '500k'], [1000000, '1M'], [1048576, '1.05M']]);
// The global shrinkage check does not cover this small board. Guard every initial
// configuration, including both max-effort Sol context lengths, before the first write.
const original = [
  'GPT-6.3 Astra/max/272000',
  'GPT-6.2 Astra/max/1000000', 'GPT-6.2 Astra/high/272000',
  'GPT-6.2 Sol/max/1000000', 'GPT-6.2 Sol/max/272000', 'GPT-6.2 Sol/high/272000', 'GPT-6.2 Sol/low/272000',
  'Claude Fable 5.2/max/1000000', 'Claude Fable 5.2/high/1000000', 'Claude Fable 5.2/low/1000000',
  'Claude Opus 5.5/max/1000000', 'Gemini 4 Neon/max/1048576', 'Gemini 4 Carbon/max/1048576', 'Grok 4.7/max/500000',
];
type Obj = Record<string, unknown>;
function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error(benchmark + ': review ' + detail);
}
function object(v: unknown): v is Obj {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}
function percent(value: unknown): number {
  check(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100, 'percentage');
  return value;
}

export function checkDiodeMethod(html: string) {
  // Scoring, judge, board mix, trial limits and token accounting are versionless.
  // Pin the visible methodology through the cost section. Review any revision before mixing results.
  check(html.length <= 2_000_000, 'page size');
  const sections = [...html.matchAll(/<section id="methodology">([\s\S]*?)<summary>How is usage by model calculated\?/g)];
  check(sections.length === 1 && createHash('sha256').update(text(sections[0][1])).digest('hex') ===
    'e899f1b2e608a49d114d19374087635ce249e0b252ddf9690aebad175c2088bf', 'public methodology');
}

function publicResults(html: string): unknown[] {
  const sets: unknown[][] = [];
  // The public configuration array shares props with privateBars. A separate "results"
  // array holds references for two examples. Resolve neither examples nor private bars.
  for (const line of nextFlight(html).split('\n')) {
    if (!line.includes('"privateBars"')) continue;
    check(/^[0-9a-f]+:[[{]/.test(line), 'page record');
    const json = line.slice(line.indexOf(':') + 1);
    const found: unknown[][] = [];
    let keys = 0;
    JSON.parse(json, (_, value: unknown) => {
      if (object(value)) {
        keys += Object.keys(value).length;
        if (Object.hasOwn(value, 'privateBars')) {
          check(object(value.privateBars) && Array.isArray(value.results), 'public results');
          found.push(value.results);
        }
      }
      return value;
    });
    const raw = (json.match(/"(?:[^"\\]|\\.)*"\s*:?/g) ?? []).filter(t => t.endsWith(':')).length;
    check(keys === raw, 'duplicate JSON keys');
    sets.push(...found);
  }
  check(sets.length === 1 && sets[0].length > 0 && sets[0].length <= 500, 'public configuration count');
  return sets[0];
}

// Compare all configurations with the publisher's rounded table, not just the top eight rows.
function printedRows(html: string) {
  const rows = new Set<string>();
  const header = ['Effort · Context', 'Score', 'Easy', 'Medium', 'Hard', 'Cost'];
  for (const m of html.matchAll(/<table aria-label="([^"]+) results by configuration">[\s\S]*?<\/table>/g)) {
    const [columns, ...values] = tables(m[0])[0].map(row => row.map(cell => cell.text));
    check(JSON.stringify(columns) === JSON.stringify(header) && values.length, 'rendered columns');
    for (const cells of values) {
      const key = JSON.stringify([text(m[1]), ...cells]);
      check(cells.length === header.length && !rows.has(key), 'duplicate or incomplete rendered row');
      rows.add(key);
    }
  }
  return rows;
}

export function parseDiodePublic(html: string): LeaderboardRow[] {
  check(html.length <= 2_000_000 && /<h2[^>]*>Public leaderboard<\/h2>/.test(html), 'public page');
  const remaining = printedRows(html);
  const seen = new Set<string>();
  const rows = publicResults(html).map((r): LeaderboardRow => {
    check(object(r) && Object.keys(r).every(k =>
      ['score', 'easy', 'medium', 'hard', 'model', 'effort', 'context', 'tokens', 'cost', 'count', 'equivalent', 'sd', 'examples'].includes(k)),
    'configuration fields');
    const { model, effort, context, tokens, cost, count, equivalent, sd, examples } = r;
    check(typeof model === 'string' && !!model && model === model.trim() && model.length < 160 &&
      typeof effort === 'string' && ['max', 'high', 'low'].includes(effort) &&
      typeof context === 'number' && contextLabels.has(context), 'model, effort or context');
    const id = [model, effort, context].join('/');
    check(!seen.has(id), 'duplicate configuration');
    seen.add(id);
    check(typeof cost === 'number' && Number.isFinite(cost) && cost > 0 &&
      typeof tokens === 'number' && Number.isSafeInteger(tokens) && tokens > 0 && typeof equivalent === 'boolean',
      'usage or pricing');
    check(count === 48 || (id === 'Grok 4.7/max/500000' && count === 47), 'attempt count');
    const [score, easy, medium, hard] = metrics.map(k => percent(r[k]));
    // Each printed input can have 0.00005 points of rounding. The single unscored
    // attempt can belong to any one difficulty. Never manufacture a missing overall.
    const totals = count === 48 ? [0] : [easy, medium, hard];
    check(totals.some(missing =>
      Math.abs((18 * easy + 18 * medium + 12 * hard - missing) / count - score) <= 0.000100001),
    'attempt-weighted score');
    const cells = [model, effort + ' · ' + contextLabels.get(context),
      ...[score, easy, medium, hard].map(x => x.toFixed(1) + '%'), '$' + cost.toFixed(2)];
    check(remaining.delete(JSON.stringify(cells)), 'rendered configuration mismatch');
    check(object(sd) && Object.keys(sd).length === 4, 'standard deviations');
    const values: Record<string, number> = {
      easy, medium, hard, contextTokens: context, tokensPerAttempt: tokens, scoredAttempts: count,
      [equivalent ? 'referenceCost' : 'recordedCost']: cost,
    };
    for (const key of metrics) values[key + 'Sd'] = percent(sd[key]);
    if (examples !== undefined) {
      check(object(examples) && Object.keys(examples).length, 'example boards');
      for (const [key, value] of Object.entries(examples)) {
        check(key === 'pcie' || key === 'ddr5', 'example board');
        values[key + 'BestOf3'] = percent(value);
      }
    }
    // The site's token figure includes input and cache traffic. The shared tokens
    // field is output only. Keep the published total in its own named metric.
    return {
      model, score, setting: effort + ', ' + context + ' context tokens', harness: 'Pi',
      cost, preserveCostPrecision: true, preserveSourceNumbers: true, metrics: values,
      ...(count === 48 ? { trials: 3 } : {}),
    };
  });
  check(!remaining.size, 'unread rendered configuration');
  return rows;
}

export function guardDiodePublic(rows: LeaderboardRow[]) {
  const resolve = makeResolver();
  const raw = new Set<string>();
  const names = new Set<string>();
  for (const row of rows) {
    const key = JSON.stringify([resolve(row.model)?.id ?? row.model, row.setting]);
    check(!names.has(key), 'duplicate model configuration');
    names.add(key);
    raw.add([row.model, row.setting?.split(',')[0], row.metrics?.contextTokens].join('/'));
  }
  check(original.every(id => raw.has(id)), 'missing release configuration');
  preservePublishedResults(benchmark, rows, name => resolve(name)?.id);
}

const board: Leaderboard = {
  benchmark, feed, url: feed + '#rankings', reference: ['Pi'],
  terms: 'Diode publishes these results in its public leaderboard HTML. The page lists an Apache license for example layouts.',
  parts: {
    easy: { name: 'Easy', group: 'Public task difficulty', note: 'Six public boards.' },
    medium: { name: 'Medium', group: 'Public task difficulty', note: 'Six public boards.' },
    hard: { name: 'Hard', group: 'Public task difficulty', note: 'Four public boards.' },
  },
  stats: {
    scoredAttempts: { name: 'Scored attempts', unit: 'count', note: 'Diode schedules 48 attempts per configuration.' },
    contextTokens: { name: 'Context length', unit: 'tokens' },
    tokensPerAttempt: { name: 'Total tokens per attempt', unit: 'tokens', better: 'lower',
      note: 'Includes uncached input, cache reads, cache writes and output, divided by 48 planned attempts.' },
    referenceCost: { name: 'Cost at reference API prices', unit: 'usd', better: 'lower',
      note: 'Estimated cost per planned attempt at reference API prices, excluding grading and infrastructure.' },
    recordedCost: { name: 'Recorded API cost estimate', unit: 'usd', better: 'lower',
      note: 'Recorded estimate per planned attempt, excluding grading and infrastructure.' },
    pcieBestOf3: { name: 'M.2 to PCIe, best of three', unit: '%', better: 'higher' },
    ddr5BestOf3: { name: 'RDIMM DDR5 tester, best of three', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed, { redirect: 'error', cache: 'no-cache' }, 1, 20_000);
    checkDiodeMethod(html);
    const rows = parseDiodePublic(html);
    guardDiodePublic(rows);
    return rows;
  },
};
export default board;
