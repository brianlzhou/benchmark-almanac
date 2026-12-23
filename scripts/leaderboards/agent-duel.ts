// The default Elo includes early votes. Cost and time use completed pairs.
// The table defaults to Typical. Six plots distinguish that estimate from mean and median.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchText, today } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const url = 'https://agentduel.com/leaderboard';
const setting = 'Early votes included';
function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('Agent Duel changed ' + why);
}
function one(source: string, re: RegExp, why: string) {
  const matches = [...source.matchAll(re)];
  check(matches.length === 1, why);
  return matches[0][1];
}
function attr(tag: string, name: string) {
  return text(one(tag, new RegExp('\\s' + name + '="([^"]*)"', 'g'), name));
}

const stat = (name: string, definition: string, unit = 'count'): MeasureColumn =>
  ({ name, definition, unit, better: null, kind: 'stat' });

export function readAgentDuel(html: string, method: string, retrieved: string, resolve: (name: string) => string | undefined = () => undefined) {
  const rules = text(method.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, ''));
  check(['Bradley–Terry', 'Ties count as ½ win', '95% posterior credible intervals', 'Battle-adjusted cost and time',
    'Developer-cluster bootstrap', '1,000 replicates', 'smooth Huber regression',
    'Only completed pairs with positive values and no early vote or stop',
    'At least 20 paired battles each for the model and reference',
    'Cost and time per task default to Typical', 'Median and Mean use least-squares adjustments for task difficulty',
  ].every(s => rules.includes(s)), 'methodology');
  const page = html.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  check(text(one(page, /<h1\b[^>]*>([\s\S]*?)<\/h1>/g, 'title')) === 'Agent Duel Leaderboard', 'scope');
  const stamp = one(page, /<p class="generated-at">Generated <time\b[^>]*datetime="([^"]+)"[^>]*>/g, 'timestamp');
  const age = Date.parse(retrieved) - Date.parse(stamp.slice(0, 10));
  check(Number.isFinite(Date.parse(stamp)) && new Date(stamp).toISOString() === stamp &&
    age >= 0 && age <= 2 * 86_400_000, 'generation date');
  const board = one(page, /<figure\b[^>]*class="board"[^>]*>([\s\S]*?)<\/figure>/g, 'default board');
  const filter = one(board, /(<a\b[^>]*id="exclude-early-votes"[^>]*>[\s\S]*?<\/a>)/g, 'filter');
  check(attr(filter, 'href') === '/leaderboard?excludeEarlyVotes=true' && text(filter) === 'Exclude early voting , off', 'early votes');
  const head = one(board, /<div\b[^>]*class="ratings-head"[^>]*>([\s\S]*?)<\/div>/g, 'header');
  check(/^Rank Model Elo ↓ 95% CI 95% interval [\d ]+ Elo Cost \/ task Time \/ task$/.test(text(head)) &&
    (board.match(/role="table" aria-label="Elo ratings"/g) ?? []).length === 1, 'columns');
  const items = [...board.matchAll(/<div\b[^>]*class="rating"[^>]*>([\s\S]*?)<\/div>/g)];
  check((board.match(/role="row"/g) ?? []).length === items.length + 1, 'unrecognized row');
  type Rated = { name: string; path: string; org: string; rank: number; score: number; low: number; high: number;
    plus: number; minus: number; typicalCost: number; typicalTime: number };
  const ranked: Rated[] = [];
  const names = new Set<string>(), paths = new Set<string>();
  for (const [, body] of items) {
    const link = one(body, /(<a\b[^>]*class="model-link"[^>]*>[\s\S]*?<\/a>)/g, 'model');
    const name = text(link), path = attr(link, 'href');
    const org = text(one(body, /<span class="org">([\s\S]*?)<\/span>/g, 'publisher'));
    check(name && org && /^\/leaderboard\/models\/[a-z0-9-]+\/[a-z0-9._-]+$/.test(path) &&
      !paths.has(path) && !names.has(name), 'model identity');
    check(name !== 'Gemini Carbon' || (path === '/leaderboard/models/google/gemini-4-carbon' && org === 'Google'), 'Carbon alias');
    paths.add(path);
    names.add(name);
    if (body.includes('class="rating-pending"')) {
      check(text(body) === '– ' + name + ' ' + org + ' Not enough votes — —', 'unranked entry');
      continue;
    }
    const prefix = String(ranked.length + 1) + ' ' + name + ' ' + org + ' ';
    const line = text(body);
    const m = line.slice(prefix.length).match(/^(\d+) \+(\d+)\/−(\d+) 95% interval (\d+)–(\d+) \$(\d+\.\d{2}) (\d+\.\d) min$/);
    check(line.startsWith(prefix) && m, 'rank, interval or units');
    const [score, plus, minus, low, high, typicalCost, typicalTime] = m.slice(1).map(Number);
    check([score, plus, minus, low, high].every(Number.isSafeInteger) && low < score && score < high &&
      Math.abs(score + plus - high) <= 1 && Math.abs(score - minus - low) <= 1 &&
      (ranked.at(-1)?.score ?? Infinity) >= score && Number.isFinite(typicalCost + typicalTime), 'bounds or order');
    ranked.push({ name, path, org, rank: ranked.length + 1, score, low, high, plus, minus, typicalCost, typicalTime });
  }
  const compact = [...board.matchAll(/<div class="compact-metrics" role="group" aria-label="Typical cost and time per task">([^<]+)<\/div>/g)];
  check(compact.length === ranked.length && compact.every(([, pair], i) =>
    pair === '$' + ranked[i].typicalCost.toFixed(2) + ' · ' + ranked[i].typicalTime.toFixed(1) + 'min'), 'compact typical values');
  const count = ranked.length;
  check(count >= 15, 'coverage');

  const first = one(page, /<section\b[^>]*aria-labelledby="first-heading"[^>]*>([\s\S]*?)<\/section>/g, 'rank distribution');
  check(first.includes('Bootstrap Elo distributions for each of the ' + count + ' ranked models.') &&
    text(first).includes('Based on 1k bootstrap resamples'), 'bootstrap scope');
  const ranges = [...first.matchAll(/<div class="ridge-layer">[\s\S]*?<div class="tip-title">([^<]+)<\/div>\s*<div class="tip-line">([^<]+)<\/div>\s*<div class="tip-note">Rank range (\d+)–(\d+) · approximate<\/div>/g)];
  const chances = [...first.matchAll(/<div class="ridge-strip-head">([\s\S]*?)<\/div>/g)];
  check(ranges.length === count && chances.length === count, 'bootstrap coverage');
  const pareto = one(page, /<figure\b[^>]*class="pareto"[^>]*>([\s\S]*?)<\/figure>/g, 'Pareto comparison');
  const plots = pareto.split(/(?=<div class="plot" role="group")/).slice(1);
  check(plots.length === 6, 'typical, mean and median plots');
  const measures = new Map<string, Map<string, number>>();
  const byPath = new Map(ranked.map(r => [r.path, r]));
  for (const plot of plots) {
    const header = attr(plot.slice(0, plot.indexOf('>')), 'aria-label');
    const h = header.match(/^Elo against (typical|mean|median) (cost|time) per task for (\d+) ranked models, (\d+) of them Pareto-optimal$/);
    check(h && Number(h[3]) === count, 'plot scope');
    const key = h[1] + ' ' + h[2];
    check(!measures.has(key), 'duplicate plot');
    const values = new Map<string, number>();
    let optimal = 0;
    for (const [tag] of plot.matchAll(/<a class="dot(?: optimal)?"[^>]*>/g)) {
      const path = attr(tag, 'href'), r = byPath.get(path);
      check(r && !values.has(path), 'plot identity');
      const prefix = r.name + ', rank ' + r.rank + ': Elo ' + r.score + ', 95% interval ' + r.low + '–' + r.high + ', ';
      const label = attr(tag, 'aria-label');
      const m = label.slice(prefix.length).match(h[2] === 'cost'
        ? /^\$(\d+\.\d{2}) per task(, Pareto-optimal)?$/ : /^(\d+\.\d) min per task(, Pareto-optimal)?$/);
      check(label.startsWith(prefix) && m && Number.isFinite(Number(m[1])) &&
        !!m[2] === tag.includes('class="dot optimal"'), 'plot value or interval');
      if (m[2]) optimal++;
      values.set(path, Number(m[1]));
    }
    check(optimal === Number(h[4]) && values.size === count, 'plot coverage');
    measures.set(key, values);
  }

  const table: MeasureTable = {
    key: 'overall', title: 'Blind coding preferences', source: url, retrieved,
    locator: 'Overall ranking and supporting charts generated ' + stamp + '.',
    condition: 'Agent Duel includes early votes in its default ranking. The Bradley–Terry model counts ties as half a win.',
    note: 'Intervals describe posterior uncertainty. Rank ranges and first-place chances come from 1,000 bootstrap samples. The typical estimates use Huber regression. The mean and median use least-squares adjustments. Cost and time exclude early votes.',
    columns: [
      { name: 'Elo', definition: 'Rating from blind developer preferences.', unit: 'elo', better: 'higher', kind: 'score' },
      stat('Lower bound', 'Lower end of the 95% posterior interval.', 'elo'),
      stat('Upper bound', 'Upper end of the 95% posterior interval.', 'elo'),
      stat('Median cost', 'Median adjusted cost per task.', 'USD'),
      stat('Median time', 'Median adjusted time per task.', 'minutes'),
      stat('Mean cost', 'Mean adjusted cost per task.', 'USD'),
      stat('Mean time', 'Mean adjusted time per task.', 'minutes'),
      stat('Rank', 'Published position in the overall ranking.'),
      stat('Chance of ranking first', 'Approximate share of bootstrap resamples in first place.', '%'),
      stat('Best rank', 'First endpoint of the approximate bootstrap rank range.'),
      stat('Worst rank', 'Second endpoint of the approximate bootstrap rank range.'),
      stat('Upper margin', 'Published positive margin above the rating.', 'elo'),
      stat('Lower margin', 'Published magnitude of the margin below the rating.', 'elo'),
      stat('Typical cost', 'Estimated cost per task from the paired model comparison.', 'USD'),
      stat('Typical time', 'Estimated time per task from the paired model comparison.', 'minutes'),
    ], rows: [],
  };
  const rows: LeaderboardRow[] = ranked.map((r, i) => {
    const [, title, line, from, to] = ranges[i];
    const bestRank = Number(from), worstRank = Number(to);
    check(text(title) === r.name && text(line) === 'Elo ' + r.score + ' +' + r.plus + '/−' + r.minus + ' · rank ' + r.rank &&
      1 <= bestRank && bestRank <= worstRank && worstRank <= count, 'bootstrap rank range');
    const chance = text(chances[i][1]).match(/^(.+) ~(\d+)% chance of ranking first$/);
    check(chance && chance[1] === r.name && Number(chance[2]) <= 100 && attr(chances[i][1], 'href') === r.path, 'first-place fraction');
    const firstPct = Number(chance[2]);
    const cost = measures.get('mean cost')!.get(r.path)!;
    const meanTime = measures.get('mean time')!.get(r.path)!;
    const medianCost = measures.get('median cost')!.get(r.path)!;
    const medianTime = measures.get('median time')!.get(r.path)!;
    const { typicalCost, typicalTime } = r;
    check([cost, meanTime, medianCost, medianTime, typicalCost, typicalTime].every(x => Number.isFinite(x) && x > 0) &&
      measures.get('typical cost')?.get(r.path) === typicalCost &&
      measures.get('typical time')?.get(r.path) === typicalTime, 'cost or time estimates');
    const model = resolve(r.name);
    table.rows.push({ label: r.name, setting: r.org + ' · ' + setting, ...(model ? { model } : {}),
      values: [r.score, r.low, r.high, medianCost, medianTime, cost, meanTime, r.rank, firstPct, bestRank, worstRank, r.plus, r.minus, typicalCost, typicalTime] });
    return { model: r.name, setting, link: new URL(r.path, url).href, score: r.score, low: r.low, high: r.high, cost,
      preserveSourceNumbers: true, preserveCostPrecision: true,
      metrics: { medianCost, medianTime, meanTime, rank: r.rank, firstPct, bestRank, worstRank, typicalCost, typicalTime } };
  });
  return { rows, tables: { 'agent-duel': [table] } };
}

async function read(resolve?: (name: string) => string | undefined, retrieved = today()) {
  const get = (page: string) => fetchText(page, { redirect: 'error' }, 1);
  return readAgentDuel(await get(url), await get(url + '/methodology'), retrieved, resolve);
}
const board: Leaderboard = {
  benchmark: 'agent-duel', url, feed: url,
  terms: 'Agent Duel robots.txt allows these public pages. The December 21 terms restrict automated voting. This reader only reads aggregate ratings and methodology.',
  headline: 'The default Bradley–Terry ranking includes early votes. The 95% bounds are posterior intervals. Cost per task is the adjusted mean. The source defaults to the typical estimate, shown separately here.',
  headlineFromFeed: true,
  aliases: { 'Gemini Carbon': 'gemini-4-carbon' },
  stats: {
    medianCost: { name: 'Adjusted median cost per task', unit: 'usd', better: 'lower' },
    medianTime: { name: 'Adjusted median time per task', unit: 'minutes', better: 'lower' },
    meanTime: { name: 'Adjusted mean time per task', unit: 'minutes', better: 'lower' },
    typicalCost: { name: 'Typical cost per task', unit: 'usd', better: 'lower' },
    typicalTime: { name: 'Typical time per task', unit: 'minutes', better: 'lower' },
    rank: { name: 'Published rank', unit: 'count', better: 'lower' },
    firstPct: { name: 'Approximate bootstrap chance of ranking first', unit: '%', better: 'higher' },
    bestRank: { name: 'Approximate bootstrap rank range start', unit: 'count', better: 'lower' },
    worstRank: { name: 'Approximate bootstrap rank range end', unit: 'count', better: 'lower' },
  },
  async fetch() { return (await read()).rows; },
  async fetchWithTables(resolve, retrieved) { return read(resolve, retrieved); },
};
export default board;
