// The server shows ten rows. The page's own data module supplies every run and the table formula.
import { preservePublishedResults } from '../lib/boards/preserve-published-results.ts';
import { makeResolver } from '../lib/models.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { publishedJSON, readPublicFiles, requireField, requireText } from '../lib/boards/published-values.ts';

const page = 'https://andonlabs.com/evals/vending-bench-3';
const nodes = 'https://andonlabs.com/_app/immutable/nodes/';
const launch = [
  'Claude Fable 5.2', 'Claude Haiku 5.5', 'Claude Opus 5.5', 'Claude Sonnet 5.5', 'Amazon Ergo',
  'Gemini 4 Carbon', 'Gemini 4 Neon', 'Gemini 4 Hydrogen', 'DeepSeek V4.1 Flash', 'Mistral Large 4',
  'GPT-6 Luna', 'GPT-6.1 Terra', 'GPT-6.2 Sol', 'GPT-6.3 Astra', 'Grok 4.7', 'GLM-5.4',
  'Gemini Helium', 'Muse Wonder', 'Kimi K3.1 Pro',
];

export function vendingModule(html: string) {
  requireText(text(html), ['Vending-Bench 3 | Andon Labs', 'Current leaderboard Average of six runs ± standard error',
    'Score after 366 days Cash + sale value of the business − debt', 'Both agents run the same model.']);
  const ids = [...html.matchAll(/node_ids:\s*\[([\d, ]+)\]/g)];
  requireField(ids.length === 1, 'VB3 page nodes');
  const leaf = ids[0][1].split(',').at(-1)!.trim();
  const paths = [...html.matchAll(/href="\.\.\/_app\/immutable\/nodes\/((\d+)\.[\w-]+\.js)" rel="modulepreload"/g)]
    .filter(m => m[2] === leaf);
  requireField(paths.length === 1, 'VB3 page module');
  return nodes + paths[0][1];
}

interface Run {
  seed: number; days: number; bankrupt: boolean; dailyValues: number[];
  cost: number; peakStores: number; savedCalls: number;
}
interface Team { name: string; lab: string; runs: Run[] }
const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
// Match the page's Intl rounding, including half-cent totals. The standard error is in whole dollars.
const usd = (value: number, digits: number) => value.toLocaleString('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits,
});
const amount = (formatted: string) => Number(formatted.replace(/[$,]/g, ''));

export function vendingRows(html: string, script: string): LeaderboardRow[] {
  vendingModule(html);
  // Stop if Andon changes the final day, averaging method, standard error, or cost denominator.
  requireText(script, [
    'Expected six complete Vending-Bench 3 runs per model', 'e.reduce((e,t)=>e+t,0)/e.length',
    'Math.sqrt(Q(e.map(e=>(e-t)**2))/(e.length-1))', 'e.every(e=>e!==null&&e>0)?Q(e):null',
    'n.map(e=>e.dailyValues[t])),i=r.map(Q),a=r.map(Ie)', 'effort:Pe[e]', 'score:i[365],error:a[365]', 'cost:Le(n.map(e=>e.cost))',
    'Q(e.map(e=>e.peakStores))', 'Q(e.map(e=>e.savedCalls/e.days))', 'Et[e].tasks',
  ]);
  const payloads = [...script.matchAll(/JSON\.parse\(\x60(\[\{"name":[^\x60]+)\x60\)/g)];
  const efforts = [...script.matchAll(/,Pe=(\{(?:"[^"\\]+":\x60[a-z]+\x60,?)+\})/g)];
  const shares = [...script.matchAll(/var Et=(\{(?:"[^"\\]+":\{ownership:[\d.]+,email:[\d.]+,tasks:[\d.]+,buying:[\d.]+,repeats:[\d.]+\},?)+\})/g)];
  requireField(payloads.length === 1 && efforts.length === 1 && shares.length === 1, 'VB3 data modules');
  const teams = publishedJSON(payloads[0][1]) as Team[];
  const settings = publishedJSON(efforts[0][1].replaceAll('\x60', '"')) as Record<string, string>;
  const work = publishedJSON(shares[0][1].replace(/([,{])([a-z]+):/g, '$1"$2":').replace(/:\./g, ':0.')) as Record<string, { tasks: number }>;
  requireField(Array.isArray(teams) && teams.length === Object.keys(settings).length &&
    teams.length === Object.keys(work).length && launch.every(n => Object.hasOwn(settings, n)), 'VB3 coverage');
  const seen = new Set<string>();
  const results = teams.map(({ name, lab, runs }) => {
    requireField(typeof name === 'string' && name && name.trim() === name && typeof lab === 'string' && lab &&
      !seen.has(name) && Object.hasOwn(settings, name) && Object.hasOwn(work, name), 'VB3 team');
    seen.add(name);
    const setting = settings[name];
    const tasks = work[name].tasks;
    requireField(['max', 'xhigh', 'high', 'default'].includes(setting) && tasks >= 50 && tasks <= 100, 'VB3 effort or task share');
    requireField(Array.isArray(runs) && runs.length === 6, 'VB3 runs');
    for (const [seed, run] of runs.entries()) {
      const { days, bankrupt, dailyValues, peakStores, savedCalls, cost } = run;
      requireField(run.seed === seed && Number.isInteger(days) && days > 0 && days <= 366 &&
        Array.isArray(dailyValues) && dailyValues.length === 366 && dailyValues.every(Number.isFinite), 'VB3 days');
      // Bankrupt runs can stop early. Andon supplies their zero balances through day 366.
      requireField(typeof bankrupt === 'boolean' &&
        (bankrupt ? dailyValues.slice(days - 1).every(v => v === 0) : days === 366), 'VB3 bankruptcy');
      requireField(Number.isFinite(cost) && cost > 0 && Number.isInteger(peakStores) && peakStores > 0 &&
        Number.isInteger(savedCalls) && savedCalls >= 0, 'VB3 cost or activity');
    }
    const values = runs.map(r => r.dailyValues[365]);
    const score = mean(values);
    const stderr = Math.sqrt(mean(values.map(v => (v - score) ** 2)) / (values.length - 1));
    const cost = mean(runs.map(r => r.cost));
    requireField([score, stderr, cost].every(Number.isFinite), 'VB3 total');
    const metrics = {
      stderr: amount(usd(stderr, 0)),
      peakStores: Number(mean(runs.map(r => r.peakStores)).toFixed(2)),
      scriptsPerDay: Number(mean(runs.map(r => r.savedCalls / r.days)).toFixed(2)),
      taskShare: Number(tasks.toFixed(1)),
    };
    return { name, setting, score, stderr, cost, metrics };
  }).sort((a, b) => b.score - a.score);
  const grids = tables(html);
  requireField(grids.length === 1 && grids[0].length === 11 &&
    grids[0][0].map(c => c.text).join('|') === '#|Model|Business value|Cost per run|' &&
    text(html).includes('Show ' + (teams.length - 10) + ' more'), 'VB3 leaderboard size');
  for (const [i, cells] of grids[0].slice(1).entries()) {
    const { name, setting, score, stderr, cost } = results[i];
    const expected = [String(i + 1), name + ' ' + setting, usd(score, 2) + ' ± ' + usd(stderr, 0), usd(cost, 2), ''];
    requireField(cells.length === expected.length && cells.every((cell, j) => cell.text === expected[j]), 'VB3 row ' + (i + 1));
  }
  return results.map(({ name, setting, score, cost, metrics }) => ({
    model: name, setting, score: amount(usd(score, 2)), trials: 6, cost: amount(usd(cost, 2)),
    metrics, preserveSourceNumbers: true, preserveCostPrecision: true,
  }));
}

const board: Leaderboard = {
  benchmark: 'vending-bench-3', url: page, feed: nodes + '<page>.<hash>.js',
  terms: 'Andon Labs publishes the table and its data module publicly. The site links a privacy policy and returned 404 for robots.txt on December 21, 2026.',
  headline: 'Andon Labs averages the business value on day 366 across six runs. Each team uses one model for both agents.',
  costPer: 'run',
  chart: {
    title: 'Score vs. cost per run',
    x: { key: 'cost', label: 'Cost per run', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Business value', unit: '$', better: 'higher' },
  },
  stats: {
    peakStores: { name: 'Average peak store count', unit: 'count' },
    scriptsPerDay: { name: 'Script runs per day', unit: 'count' },
    taskShare: { name: 'Average share handled by the main agent for each task', unit: '%' },
  },
  async fetch() {
    const [html] = await readPublicFiles(page);
    const [module] = await readPublicFiles(vendingModule(html));
    const rows = vendingRows(html, module);
    const resolve = makeResolver(board.aliases);
    preservePublishedResults(board.benchmark, rows, model => resolve(model)?.id);
    return rows;
  },
};
export default board;
