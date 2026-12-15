// LiveBench publishes release dates for task sets. It adds rows after those dates.
// Only the compact dates in the site's v2 selector refer to Linux sandbox runs.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const site = 'https://livebench.ai';
const pause = () => new Promise(resolve => setTimeout(resolve, 1100));
const suites = ['Long Agentic', 'Design', 'Coding', 'Browser', 'Data Analysis', 'Research', 'Reasoning'];
const column = (s: string) => s.toLowerCase().replaceAll(' ', '_');
const measured = 'long_agentic:Performance Optimisation';
const prices = ['avg_input_tokens', 'avg_output_tokens', 'input_price_per_million', 'output_price_per_million'];
const iso = (d: string) => [d.slice(0, 4), d.slice(4, 6), d.slice(6)].join('-');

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
      const open = body.match(/,openweight:!([01])(?:,|$)/)?.[1];
      check(open !== undefined || !body.includes(',openweight:'), 'Unexpected openweight flag');
      entries.set(model, { setting, ...(open === undefined ? {} : { open: open === '0' }) });
    }
  }
  check(entries.size > 0, 'Missing model metadata');
  return { release: dates.at(-1)!, entries };
}

function table(text: string, columns: string[], name: string) {
  // The site uses plain, single-line, unquoted fields for both release files.
  const [header, ...data] = text.trimEnd().split(/\r?\n/);
  check(!text.includes('"') && data.every(row => row.split(',').length === columns.length), 'Damaged ' + name);
  exact(header.split(','), columns, name);
  const rows = parseCsv(text);
  const map = new Map(rows.map(row => [row.model, row]));
  check(rows.length === data.length && map.size === rows.length && rows.length >= 15, 'Missing or repeated rows in ' + name);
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

export function parseV2(js: string, scores: string, specs: string, costs: string, breakdown: string, notes: string) {
  const { entries, release } = releaseInfo(js);
  const guide: unknown = JSON.parse(notes);
  check(Array.isArray(guide) && guide.every(note => typeof note === 'string'), 'Invalid release notes');
  const single = guide.some(note => /from a single run\b/.test(note));
  const tableRows = table(scores, ['model', ...suites.map(column)], 'table.csv');
  const money = table(costs, ['model', ...prices, ...suites.map(column).flatMap(k => [k, 'nq_' + k, 'out_' + k])], 'cost.csv');
  const models = Array.from(tableRows.keys());
  exact(Array.from(money.keys()), models, 'cost models');
  const { _overall_weights: weights = {}, ...cats } = JSON.parse(specs);
  exact(Object.keys(cats), suites, 'categories.json');
  for (const [key, w] of Object.entries(weights)) {
    check(suites.includes(key) && typeof w === 'number' && Number.isFinite(w) && w > 0, 'Bad weight for ' + key);
  }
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
      const count = value(c['nq_' + k], 'nq_' + k);
      check(count === counts[suite], 'Cost denominator disagrees with ' + model + ' ' + suite + ' parts');
      metrics['nq_' + k] = count;
      tasks += count;
      const price = value(c[k], k + ' cost');
      metrics['suiteCost:' + k] = price;
      dollars += price;
      const out = 'out_' + k;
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
    rows.push({ model, ...info, ...(single ? { trials: 1 } : {}), score, cost: metrics.cost, tokens: output / tasks, metrics });
  }
  const weighted = suites.filter(s => (weights[s] ?? 1) !== 1).map(s => s + ' ×' + weights[s]);
  const rule = weighted.length ? weighted.join(', ') + ', all other suites ×1' : 'all suites ×1';
  const headline = 'LiveBench uses the weighted mean of seven suite scores for the ' + iso(release) + ' task set (' + rule + ').';
  return { rows, parts, stats, headline };
}

const board: Leaderboard = {
  benchmark: 'livebench-2-0',
  headlineFromFeed: true,
  url: site,
  feed: site + '/data/<newest v2 release>/table.csv, categories.json, cost.csv, breakdown.json and notes.json',
  terms: 'LiveBench publishes these files under CC BY 4.0 and permits public reads.',
  aliases: {
    'muse-wonder-1.0': 'muse-wonder',
    'mistral-large-4-0': 'mistral-large-4-le-chonk',
  },
  chart: {
    title: 'Score vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Global Average', unit: '%', better: 'higher' },
    note: 'Global Average against total suite cost divided by the number of tasks in those suites.',
  },
  async fetch() {
    const html = await fetchText(site + '/');
    const src = html.match(/src="\.?\/?(static\/js\/main\.[\w]+\.js)"/)?.[1];
    check(src, 'Missing site script');
    await pause();
    const js = await fetchText(site + '/' + src);
    const { release } = releaseInfo(js);
    const read = async (name: string) => {
      await pause();
      return fetchText(site + '/data/' + release + '/' + name);
    };
    const result = parseV2(js, await read('table.csv'), await read('categories.json'), await read('cost.csv'), await read('breakdown.json'), await read('notes.json'));
    board.headline = result.headline;
    board.parts = result.parts;
    board.stats = result.stats;
    board.exactMetrics = Object.keys(result.stats);
    return result.rows;
  },
};

export default board;
