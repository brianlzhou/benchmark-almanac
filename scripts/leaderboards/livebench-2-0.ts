// LiveBench publishes release dates for task sets. It adds rows after those dates.
// Only the compact dates in the site's v2 selector refer to Linux sandbox runs.
import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const site = 'https://livebench.ai';
const pause = () => new Promise(resolve => setTimeout(resolve, 1100));
const suites = ['Long Agentic', 'Design', 'Coding', 'Browser', 'Data Analysis', 'Research', 'Reasoning'];
const column = (s: string) => s.toLowerCase().replaceAll(' ', '_');
const measured = 'long_agentic:Performance Optimisation';
const prices = ['avg_input_tokens', 'avg_output_tokens', 'input_price_per_million', 'output_price_per_million'];
const iso = (d: string) => [d.slice(0, 4), d.slice(4, 6), d.slice(6)].join('-');

// The selector lists task sets, not successive snapshots of one comparable score.
// Pin each set's sorted suite -> [part name, task count] pairs. Model additions and
// score updates do not change this fingerprint. A new task set needs its own ID.
const editions = {
  '20261014': { minimum: 55, layout: 'd03460b87120f8a78dffcbba0f0a5b05b60874296ded8469bb31c065c7a87bec' },
  '20261025': { minimum: 32, layout: '4ee2dd308d2e54d8beb9ce8c939eafdcf98ec54e5a3211695f1d8aa112d489ec' },
  '20261106': { minimum: 48, layout: '44789c4486aaf95190309217993cdf58c90a6da3aa2cae352ed6977b8bc6af21' },
  '20261216': { minimum: 31, layout: '5d88cd74707e474f2119daa6f3e18ca763da908eb03ef9e4e21c56ff1e77d92e' },
};
type Edition = keyof typeof editions;
const cards: Record<string, string> = {
  'nemotron-lightning-3.5': 'NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16',
  'nemotron-ultra-3': 'NVIDIA-Nemotron-3-Ultra-550B-A55B-BF16',
};

function check(test: unknown, message: string): asserts test {
  if (!test) throw new Error('LiveBench 2.0: ' + message);
}

function exact(actual: string[], required: string[], where: string) {
  check(actual.length === required.length && required.every(k => actual.includes(k)), 'Unexpected keys in ' + where);
}

export function releaseInfo(js: string) {
  const lists = Array.from(js.matchAll(/=\[((?:"20\d{6}",?)+)\]/g));
  check(lists.length === 1, 'Ambiguous or missing release list');
  const dates = lists[0][1].match(/20\d{6}/g)!;
  for (const [ix, date] of dates.entries()) {
    const d = Date.parse(iso(date));
    check(Number.isFinite(d) && new Date(d).toISOString().startsWith(iso(date)), 'Invalid release ' + date);
    check(!ix || dates[ix - 1] < date, 'Unexpected order in release list');
  }
  const objects = Array.from(js.matchAll(/[,;\s]\w{1,3}=(\{(?:"[\w.-]+"|\w+):\{displayName:[\s\S]*?\}\})[,;]/g));
  const entries = new Map<string, { setting: string; open?: boolean }>();
  for (const match of objects) {
    for (const m of match[1].matchAll(/[{,](?:"([\w.-]+)"|(\w+)):\{displayName:([^{}]*)\}/g)) {
      const model = m[1] || m[2];
      const body = m[3];
      const setting = body.match(/,effort:"([^"]+)"/)?.[1];
      if (!setting) continue;
      check(!entries.has(model), 'Duplicate effort for ' + model);
      if (model === 'mistral-large-4-0') {
        check(body.includes('url:"https://mistral.ai/news/mistral-large-4-oss/"') && body.includes('version:"1029"') &&
          body.includes('openweight:!0'), 'Changed edition for Mistral Large 4 1029');
      }
      if (Object.hasOwn(cards, model)) {
        check(body.includes('huggingface:"https://huggingface.co/nvidia/' + cards[model] + '"'), 'Changed model card for ' + model);
      }
      const open = body.match(/,openweight:!([01])(?:,|$)/)?.[1];
      check(open !== undefined || !body.includes(',openweight:'), 'Unexpected openweight flag');
      entries.set(model, { setting, ...(open === undefined ? {} : { open: open === '0' }) });
    }
  }
  check(entries.size > 0, 'Missing model metadata');
  return { dates, entries };
}

function table(text: string, columns: string[], name: string) {
  // The site uses plain, single-line, unquoted fields for both release files.
  const [header, ...data] = text.trimEnd().split(/\r?\n/);
  check(!text.includes('"') && data.every(row => row.split(',').length === columns.length), 'Damaged ' + name);
  exact(header.split(','), columns, name);
  const rows = parseCsv(text);
  const map = new Map(rows.map(row => [row.model, row]));
  check(rows.length === data.length && map.size === rows.length, 'Missing or repeated rows in ' + name);
  for (const id of map.keys()) check(/^[\w.-]+$/.test(id), 'Invalid model in ' + name);
  return map;
}

function value(n: string, context: string, max = Number.MAX_SAFE_INTEGER) {
  check(/^\d+(?:\.\d+)?$/.test(n) && Number(n) <= max, 'Invalid ' + context);
  return Number(n);
}

interface Breakdown {
  parts: { name: string; gloss: string; tasks: number }[];
  models: Record<string, { scores: Record<string, number> }>;
}

export function parseV2(release: Edition, metadata: ReturnType<typeof releaseInfo>,
  scores: string, specs: string, costs: string, breakdown: string, notes: string) {
  const { dates, entries } = metadata;
  check(Object.hasOwn(editions, release) && dates.includes(release), 'Missing release ' + release);
  const first = release === '20261014';
  const guide: unknown = JSON.parse(notes);
  check(Array.isArray(guide) && guide.every(note => typeof note === 'string'), 'Invalid release notes');
  check(guide.some(note => /from a single run\b/.test(note)), 'Changed run protocol');
  check(guide.some(note => note.startsWith(first ? 'Overall is the mean' : 'Overall is the weighted mean')), 'Changed overall rule');
  const change = guide.filter(note => note.startsWith('New in this release'));
  check(release === '20261216'
    ? change.length === 1 && change[0].includes(iso(release)) && change[0].includes('Design scoring was updated')
    : !change.length, 'Release notes disagree with ' + release);
  const tableRows = table(scores, ['model', ...suites.map(column)], 'table.csv');
  const money = table(costs, ['model', ...prices, ...suites.map(column).flatMap(k => [k, 'nq_' + k, 'out_' + k])], 'cost.csv');
  const models = Array.from(tableRows.keys());
  check(models.length >= editions[release].minimum, 'Incomplete release ' + release);
  exact(Array.from(money.keys()), models, 'cost models');
  const { _overall_weights: weights = {}, ...cats } = JSON.parse(specs);
  exact(Object.keys(cats), suites, 'categories.json');
  const expected = first ? {} : { 'Long Agentic': 2, Coding: 1.5, Design: 1.5 };
  exact(Object.keys(weights), Object.keys(expected), 'suite weights');
  for (const [key, w] of Object.entries(expected)) check(weights[key] === w, 'Changed weight for ' + key);
  const detail: Record<string, Breakdown> = JSON.parse(breakdown);
  exact(Object.keys(detail), suites, 'breakdown.json');
  const parts: Record<string, BoardPart> = {};
  const stats: Record<string, BoardStat> = {
    avg_input_tokens: { name: 'Average input tokens per task', unit: 'tokens' },
    avg_output_tokens: { name: 'Average output tokens per task', unit: 'tokens' },
    input_price_per_million: { name: 'Input price per million tokens', unit: 'usd-per-mtok', better: 'lower' },
    output_price_per_million: { name: 'Output price per million tokens', unit: 'usd-per-mtok', better: 'lower' },
    cost: { name: 'Cost per task', unit: 'usd', better: 'lower' },
    costPerSuccess: { name: 'Cost per successful task', unit: 'usd', better: 'lower', note: 'Cost per task divided by the overall score as a fraction.' },
    tasks: { name: 'Tasks in the cost calculation', unit: 'count' },
  };
  for (const suite of suites) {
    const k = column(suite);
    check(Array.isArray(cats[suite]) && cats[suite].length === 1 && cats[suite][0] === k, 'Changed suite ' + suite);
    parts[suite] = { name: suite, group: 'Category' };
    stats['suiteCost:' + k] = { name: suite + ' suite cost', unit: 'usd', better: 'lower' };
    stats['nq_' + k] = { name: suite + ' tasks', unit: 'count' };
    stats['out_' + k] = { name: suite + ' average output tokens', unit: 'tokens' };
  }
  const counts: Record<string, number> = {};
  for (const suite of suites) {
    const d = detail[suite];
    exact(Object.keys(d), ['models', 'parts'], suite);
    exact(Object.keys(d.models), models, suite + ' models');
    check(Array.isArray(d.parts) && d.parts.length > 0, 'Missing breakdown for ' + suite);
    counts[suite] = 0;
    for (const part of d.parts) {
      exact(Object.keys(part), ['name', 'gloss', 'tasks'], suite + ' part');
      const name = part.name;
      const key = column(suite) + ':' + name;
      check(typeof name === 'string' && name.trim() && !(key in parts), 'Duplicate or missing part in ' + suite);
      check(Number.isSafeInteger(part.tasks) && part.tasks > 0, 'Invalid task count in ' + key);
      counts[suite] += part.tasks;
      const count = part.tasks === 1 ? '1 task' : part.tasks + ' tasks';
      parts[key] = key === measured
        ? { name, group: suite, unit: 'score', note: count + ' scored on measured performance. The source reports values above 100.' }
        : { name, group: suite, note: count + '.' };
    }
  }
  const layout = Object.fromEntries(Object.keys(detail).sort().map(suite =>
    [suite, detail[suite].parts.map(p => [p.name, p.tasks]).sort()]));
  check(createHash('sha256').update(JSON.stringify(layout)).digest('hex') === editions[release].layout,
    'Task breakdown disagrees with ' + release);
  const rows: LeaderboardRow[] = [];
  for (const [model, r] of tableRows) {
    const info = entries.get(model);
    check(info, 'No effort for ' + model);
    const c = money.get(model)!;
    const metrics: Record<string, number> = {};
    for (const price of prices) metrics[price] = value(c[price], price);
    let sum = 0, denom = 0, dollars = 0, tasks = 0, output = 0;
    for (const suite of suites) {
      const k = column(suite);
      const weight = weights[suite] ?? 1;
      // A suite headline need not equal the task-weighted mean of its visible parts.
      metrics[suite] = value(r[k], model + ' ' + k, 100);
      sum += metrics[suite] * weight;
      denom += weight;
      const { parts: items, models } = detail[suite];
      exact(Object.keys(models[model]), ['scores'], suite + ' model record');
      const v = models[model].scores;
      exact(Object.keys(v), items.map(item => item.name), model + ' ' + suite);
      for (const [name, score] of Object.entries(v)) {
        const key = k + ':' + name;
        check(typeof score === 'number' && score >= 0 && Number.isFinite(score), 'Invalid score for ' + name);
        if (score > 100) {
          // LiveBench reports 104.9 here for GPT-6.3 Astra. Capping the score breaks its suite mean.
          const average = items.reduce((sum, p) => sum + p.tasks * v[p.name], 0) / counts[suite];
          check(key === measured && Math.abs(average - metrics[suite]) <= 0.101, 'Unconfirmed score above 100 for ' + name);
        }
        metrics[key] = score;
      }
      const nq = 'nq_' + k, out = 'out_' + k;
      // October 14 has model-specific billing counts. LiveBench sums positive
      // counts from cost.csv, independently of the scored tasks in breakdown.json.
      if (first && c[nq] === '' && c[k] === '' && c[out] === '') {
        check((model === 'claude-haiku-4.5' && (k === 'data_analysis' || k === 'reasoning')) ||
          (model === 'glm-5.3' && k === 'browser'), 'Unexpected missing costs for ' + model + ' ' + k);
        continue;
      }
      const count = value(c[nq], nq);
      const price = value(c[k], k + ' cost');
      const historical = first && (
        (k === 'long_agentic' && [17, 22, 23, 24, 25, 28, 29].includes(count)) ||
        (k === 'research' && count === 25 && ['glm-5.3', 'gemini-4-argon'].includes(model)) ||
        (k === 'browser' && count === 0 && price === 0 && c[out] === '' && ['beam-1.0', 'deepseek-v4-flash'].includes(model))
      );
      check(count === counts[suite] || historical, 'Cost denominator disagrees with ' + model + ' ' + suite + ' parts');
      metrics[nq] = count;
      metrics['suiteCost:' + k] = price;
      tasks += count;
      dollars += price;
      // The site coerces an empty per-suite output cell to zero only for the aggregate.
      // Avoid fabricating the missing suite metric. Ergo 1.0 has no Browser output.
      if (c[out] === '') check(price === 0 && metrics[suite] === 0, 'Missing output in a scored or priced suite');
      else {
        metrics[out] = value(c[out], out);
        output += metrics[out] * count;
      }
    }
    const score = Number((sum / denom).toFixed(2));
    metrics.tasks = tasks;
    metrics.cost = dollars / tasks;
    if (score > 0) metrics.costPerSuccess = metrics.cost / score * 100;
    rows.push({ model, ...info, trials: 1, score, cost: metrics.cost, tokens: output / tasks, metrics });
  }
  const weighted = suites.filter(s => (weights[s] ?? 1) !== 1).map(s => s + ' ×' + weights[s]);
  const rule = weighted.length ? weighted.join(', ') + ', all other suites ×1' : 'all suites ×1';
  const headline = 'LiveBench uses the ' + (first ? 'mean' : 'weighted mean') +
    ' of seven suite scores for the ' + iso(release) + ' task set (' + rule + ').';
  return { rows, parts, stats, headline };
}

// A sync reads the same public selector for all four dated boards.
let pending: Promise<ReturnType<typeof releaseInfo>> | undefined;
function selector() {
  return pending ??= (async () => {
    const html = await fetchText(site + '/');
    const src = html.match(/src="\.?\/?(static\/js\/main\.[\w]+\.js)"/)?.[1];
    check(src, 'Missing site script');
    await pause();
    const js = await fetchText(site + '/' + src);
    return releaseInfo(js);
  })().catch(error => {
    pending = undefined;
    throw error;
  });
}

export function livebenchEdition(release: Edition): Leaderboard {
  const base = site + '/data/' + release + '/';
  const board: Leaderboard = {
    benchmark: release === '20261106' ? 'livebench-2-0' : 'livebench-2-0-' + iso(release),
    headlineFromFeed: true,
    url: site + '/#/release/' + iso(release),
    feed: base + 'table.csv',
    terms: 'LiveBench publishes these files under CC BY 4.0 and permits public reads.',
    aliases: {
      'muse-wonder-1.0': 'muse-wonder',
      'nemotron-lightning-3.5': 'nemotron-3-5-lightning-30b-a3b',
      'nemotron-ultra-3': 'nemotron-3-ultra',
      'mistral-large-4-0': 'mistral-large-4-le-chonk',
    },
    chart: {
      title: 'Score vs. cost per task',
      x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower', log: true },
      y: { key: 'score', label: 'Global Average', unit: '%', better: 'higher' },
      note: release === '20261014'
        ? 'LiveBench divides each model’s available costs by the task counts in its cost file. These counts can differ from the scored task counts.'
        : 'Global Average against total suite cost divided by the number of tasks in those suites.',
    },
    async fetch() {
      const metadata = await selector();
      check(metadata.dates.includes(release), 'Missing release ' + release);
      const read = async (name: string) => {
        await pause();
        return fetchText(base + name);
      };
      const result = parseV2(release, metadata, await read('table.csv'), await read('categories.json'),
        await read('cost.csv'), await read('breakdown.json'), await read('notes.json'));
      board.headline = result.headline;
      board.parts = result.parts;
      board.stats = result.stats;
      board.exactMetrics = Object.keys(result.stats);
      return result.rows;
    },
  };
  return board;
}

// Keep the original board ID for its November 6 scores and first-seen history.
export default livebenchEdition('20261106');
