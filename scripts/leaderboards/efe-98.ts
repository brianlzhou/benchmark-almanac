import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { jsonAt, nextFlight, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const benchmark = 'efe-98';
const url = 'https://www.withplayground.ai/leaderboard/benchmarks/efe-98';
const method = 'https://www.withplayground.ai/leaderboard/methodology';
type Resolve = (label: string) => string | undefined;
type Entry = { name: string; model: string; v: number[]; cost: number; time: number; costEst: boolean; timeEst: boolean };

// The caption still describes only the first run. The methodology dates three later complete runs.
// November 18 is the announcement date. Playground gives no run day for GPT-6.2 Astra.
const full = new Map<string, { passed: number; date?: string }>([
  ['GPT-6.3 Astra', { passed: 85, date: '2026-12-11' }],
  ['GPT-6.2 Astra', { passed: 75 }],
  ['Claude Opus 5.6', { passed: 74, date: '2026-12-21' }],
  ['GPT-6.2 Sol', { passed: 58, date: '2026-12-02' }],
]);
const matched = new Set([
  'Claude Fable 5.2', 'GPT-6 Astra', 'GPT-6.1 Sol', 'Gemini 4 Argon', 'Claude Opus 5.5',
  'Kimi K3.1 Pro', 'Gemini 3.8 Flash', 'Qwen3.8 Max', 'DeepSeek V4.1 Flash', 'GLM 5.3 Flash',
]);

// Test the published precision without assigning a numerator to a rounded percentage.
const matchedRates = new Set(Array.from({ length: 97 }, (_, n) => Number((100 * n / 96).toFixed(1))));

function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error('Review EFE-98 ' + detail);
}

function comparison(retrieved: string): MeasureTable {
  return {
    key: 'matched-96',
    title: 'Embodied First Exam comparisons on 96 matched tests',
    source: url, locator: 'Leaderboard, Pass rate, Cost / task and Time / task. The methodology gives the Qwen3.8 Max count.',
    retrieved,
    condition: 'Playground matched 96 of the 98 tests to published Embodied First Exam results. These comparisons exclude the four complete EFE-98 runs.',
    note: 'Playground weights the exam’s per-suite estimates of cost and agent time by the EFE-98 task mix. The averages cover graded trials across all modes.',
    columns: [
      { name: 'Pass rate', definition: 'Published share of matched tests passed.', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Tests matched', definition: 'Tests with comparable results from the original exam.', unit: 'count', better: null, kind: 'stat' },
      { name: 'Tests passed', definition: 'Exact count when the methodology gives one.', unit: 'count', better: 'higher', kind: 'stat' },
      { name: 'Weighted cost per task', definition: 'Estimated cost from the original exam’s suite averages.', unit: 'usd', better: 'lower', kind: 'stat' },
      { name: 'Weighted time per task', definition: 'Agent time from the original exam’s suite averages.', unit: 'seconds', better: 'lower', kind: 'stat' },
    ],
    rows: [],
  };
}

export function readEfe98(html: string, methodology: string, resolve: Resolve, retrieved: string) {
  const page = text(html);
  const notes = text(methodology);
  check([
    'Share of tests passed (%), one attempt per test.',
    "published per-test results on the 96 tests that could be matched",
    "The exam's ten published agents have no result of their own here.",
    "published per-suite averages (its own cost estimate and agent time, over every graded trial in all modes), weighted by EFE-98's tests per suite",
    "GPT-6.2 Astra's cost is its logged tokens at API list price",
    'Exam version ebd10b6 Mode Standard, 1 attempt',
    'ebd10b62b0f4d5c299c3249555d2746e9eb51880',
    'Leaderboard Entries 14 ',
    'Time per attempt Published or measured for 5 of 5 models. Cost per attempt Published for 5 of 5 models.',
    '# Model Pass rate ↓ Cost / task ↓ Time / task ↓',
  ].every(s => page.includes(s)), 'scope or units');
  check([
    'December 11, 2026 updated the methodology',
    'Our EFE-98 runs add GPT-6.3 Astra, 85 of 98 tests on its release day, and GPT-6.2 Sol, 58 of 98 in a run from December 2.',
    'GPT-6.3 Astra passes 85 of the 98 tests, Claude Opus 5.6 74 and GPT-6.2 Sol 58, in our runs of December 11, December 21 and December 2,',
    "Claude Opus 5.6, which Anthropic released on December 21, passes 74 of EFE-98's 98 tests in our run",
    'Qwen3.8 Max, which the exam stopped listing on November 20, passes 5 of the 96 comparable tests.',
    'GPT-6.2 Astra, which passed 75 of the 98 tests',
  ].every(s => notes.includes(s)), 'counts or run dates');
  const run = page.match(/GPT-6\.2 Astra cost \$(\d+) GPT-6\.2 Astra time (\d+) h (\d+) min Set up the exam/);
  check(run && Number.isSafeInteger(Number(run[1])) && Number(run[1]) > 0, 'whole-run cost');
  const runMinutes = Number(run[2]) * 60 + Number(run[3]);
  check(Number.isSafeInteger(runMinutes) && runMinutes > 0 && Number(run[3]) < 60, 'whole-run time');

  // The page payload retains fractional cents and seconds. Verify against each visible cell.
  const flight = nextFlight(html);
  const marker = '{"rows":[';
  const at = flight.indexOf(marker);
  check(at >= 0 && at === flight.lastIndexOf(marker), 'table payload');
  const data = jsonAt<{ cols: string[]; rows: Entry[] }>(flight, at);
  const anchors = [...html.matchAll(/<a\b[^>]*role="row"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  check(JSON.stringify(data.cols) === '["Pass rate"]' && Array.isArray(data.rows) &&
    data.rows.length === full.size + matched.size && anchors.length === data.rows.length, 'entry coverage');
  const table = comparison(retrieved);
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  const ids = new Set<string>();
  for (const [index, item] of data.rows.entries()) {
    check(item && Object.keys(item).sort().join() === 'cost,costEst,logo,model,name,org,time,timeEst,v', 'row fields');
    const { name, model, v, cost, time, costEst, timeEst } = item;
    check((full.has(name) || matched.has(name)) && !seen.has(name), 'participant ' + name);
    seen.add(name);
    const id = resolve(name);
    check(!id || !ids.has(id), 'duplicate model ' + name);
    if (id) ids.add(id);
    const [, href, body] = anchors[index];
    const cells = body.split(/<span\b[^>]*role="cell"[^>]*>/).slice(1).map(text);
    check(model === name.toLowerCase().replace(/[. ]/g, '-') && href === '/leaderboard/models/' + model &&
      cells.length === 5 && cells[0] === String(index + 1) && cells[1] === name, 'model link or columns');
    check(Array.isArray(v) && v.length === 1 && Number.isFinite(v[0]) && v[0] >= 0 && v[0] <= 100 &&
      Number(v[0].toFixed(1)) === v[0] && cells[2] === v[0].toFixed(1), 'pass rate for ' + name);
    const seconds = Math.round(time);
    const clock = Math.floor(seconds / 60) + ' min ' + String(seconds % 60).padStart(2, '0') + ' s';
    check(Number.isFinite(cost) && cost > 0 && Number.isFinite(time) && time > 0 &&
      costEst === false && timeEst === false &&
      cells[3] === '$' + cost.toFixed(cost < 1 ? 3 : 2) && cells[4] === clock, 'cost, time or estimate status for ' + name);

    const complete = full.get(name);
    if (complete) {
      check(v[0] === Number((100 * complete.passed / 98).toFixed(1)), 'complete count for ' + name);
      const metrics: Record<string, number> = { passed: complete.passed, total: 98, time };
      if (name === 'GPT-6.2 Astra') {
        metrics.runCost = Number(run[1]);
        metrics.runMinutes = runMinutes;
      }
      rows.push({
        model: name, score: v[0], setting: 'Standard, 98 tests, one attempt', trials: 1,
        ...(complete.date ? { date: complete.date } : {}), link: new URL(href, url).href,
        cost, metrics, preserveSourceNumbers: true, preserveCostPrecision: true,
      });
    } else {
      // Reject rates incompatible with this denominator. Never fill missing counts from rounded percentages.
      const passed = name === 'Qwen3.8 Max' ? 5 : null;
      check(matchedRates.has(v[0]) && (passed === null || v[0] === Number((100 * passed / 96).toFixed(1))),
        'matched percentage for ' + name);
      table.rows.push({ label: name, ...(id ? { model: id } : {}), values: [v[0], 96, passed, cost, time] });
    }
  }
  check(rows.length === full.size && table.rows.length === matched.size, 'partition');
  return { rows, tables: { [benchmark]: [table] } };
}

async function load(resolve: Resolve, retrieved: string) {
  const html = await fetchText(url);
  return readEfe98(html, await fetchText(method), resolve, retrieved);
}

const board: Leaderboard = {
  benchmark, url,
  feed: url + ' (Pass rate, cost and time, cross-checked against ' + method + ')',
  terms: 'Public score table and methodology pages. Robots.txt allows these paths and excludes /api/, /preview/ and /console/. No separate terms linked.',
  headline: 'Four runs cover all 98 tests. The separate comparison table covers 96 tests from the original exam.',
  costPer: 'task',
  stats: {
    passed: { name: 'Tests passed', unit: 'count', better: 'higher' },
    total: { name: 'Tests attempted', unit: 'count' },
    cost: { name: 'Cost per task', unit: 'usd', better: 'lower', note: 'Playground prices the logged tokens for GPT-6.2 Astra at API list prices.' },
    time: { name: 'Time per task', unit: 'seconds', better: 'lower' },
    runCost: { name: 'Whole run cost', unit: 'usd', note: 'Playground reports this total separately for GPT-6.2 Astra.' },
    runMinutes: { name: 'Whole run time', unit: 'minutes', note: 'Playground reports elapsed time separately from average time per task.' },
  },
  fetchWithTables: load,
  fetch: async () => (await load(() => undefined, new Date().toISOString().slice(0, 10))).rows,
};
export default board;
