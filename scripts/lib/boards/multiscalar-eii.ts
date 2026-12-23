// Multiscalar Intelligence, Economic Intelligence Index 1.0.0. Reformatted under CC BY 4.0.
// https://multiscalar.ai/eii/ and https://creativecommons.org/licenses/by/4.0/
import { createHash } from 'node:crypto';
import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { jsonAt, nextFlight, tables, text } from '../html.ts';
import { fetchText } from '../util.ts';

const root = 'https://multiscalar.ai/eii/';
const ids = {
  eii: 'economic-intelligence-index-multiscalar',
  auction: 'auction-bench-multiscalar',
  bargain: 'bargain-bench-multiscalar',
  treasury: 'treasury-bench-multiscalar',
};
type Key = keyof typeof ids;
type Point = { name: string; x: number; y: number };
type Costs = { model: string; parts: number[] };
const parts = ['ecommerce', 'coffee', 'bargain', 'pricing', 'auction', 'treasury'];
const labels = ['E-Commerce Bench', 'CoffeeBench', 'Bargain Bench', 'EconEvals pricing', 'Auction-Bench', 'Treasury-Bench'];
// These hashes cover the published scores, auxiliary outcomes, labels and cost series.
// The cross-linked tables are dated. A new edition or revised run needs a joint review.
const signatures = {
  eii: 'ebbe26096460020ea9bfa474c84e82a0bcbb8f146310b336116bfa6ebb59dc28',
  auction: 'a56ea586a6d9e193c202a2074ffeef452568cbdabed8cfba93c78313dbc18706',
  bargain: 'fefbc616ffcaf4c1faeb4669e7d032dda170e775bbd5bc18ac3de477a08c0440',
  treasury: '70190b64e14edc769939524c5c850bedb2665fbc8912a6e81189686e3e10cb75',
};

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Review Multiscalar EII 1.0.0 ' + what);
}

function array<T>(flight: string, prefix: string): T[] {
  const i = flight.indexOf(prefix);
  check(i >= 0, 'chart series');
  return jsonAt<T[]>(flight, flight.indexOf('[', i));
}

function number(s: string) {
  const value = Number(s.replace('−', '-').replace(/[£$,%]/g, ''));
  check(s.trim() && Number.isFinite(value), 'number');
  return value;
}

function project(key: Key, html: string) {
  const suite = key === 'eii';
  const page = text(html);
  if (suite) {
    check(page.includes('Version 1.0.0') && page.includes('Updated 17 December 2026') &&
      page.includes('mean score over the six benchmarks') && page.includes('90% confidence intervals'), 'edition');
  } else {
    check(page.includes('mean of its runs') && page.includes('lowest to highest run'), 'run ranges');
  }
  check(page.includes('Higher is better.') && page.includes('0 to 100'), 'scale');
  const grids = tables(html);
  check(grids.length === (suite ? 3 : 2), 'table count');
  const grid = grids[suite ? 0 : 1].map(r => r.map(c => c.text));
  const bars = [...html.matchAll(/<li\b[^>]*data-row[^>]*>([\s\S]*?)<\/li>/g)]
    .map(m => text(m[1])).filter(s => /, (?:range|Lowest to highest run) /.test(s));
  const flight = nextFlight(html);
  const views = [...flight.matchAll(/"views":(?=\[\{"key":)/g)]
    .map(m => jsonAt<{key: string; points: Point[]}[]>(flight, m.index! + m[0].length)[0]);
  check(views.length === (suite ? 2 : 1) && views[0].key === 'cost' && (!suite || views[1].key === 'tokens'), 'axes');
  const points = views[0].points;
  const tokens = suite ? views[1].points : null;
  const costs = suite ? array<Costs>(flight, '"rows":[{"model":"Gemini 4 Neon","parts":') : null;
  if (suite) {
    const names = array<{ label: string }>(flight, '"series":[{"label":').map(s => s.label);
    check(JSON.stringify(names) === JSON.stringify(labels), 'cost labels');
  }
  const fields = { grid, bars, points, parts: costs, tokens };
  check(createHash('sha256').update(JSON.stringify(fields)).digest('hex') === signatures[key], key + ' source data');
  return fields;
}

// Run extrema describe repeated trials. Only the index has confidence intervals.
export function multiscalarRows(key: Key, html: string, index?: LeaderboardRow[]): LeaderboardRow[] {
  const { grid, bars, points, parts: costs, tokens } = project(key, html);
  return points.map(({ name: model, x, y }, i) => {
    const row = grid[i + 1];
    const label = key === 'eii' ? row[0] : row[0] + ' ' + row[1];
    const shown = row[key === 'eii' ? 1 : 2];
    check(label === (i + 1) + ' ' + model && Math.abs(+shown - y) < 0.05001, 'rank or precision');
    const bar = bars[i];
    const bounds = /, (?:range|Lowest to highest run) ([\d.]+) to ([\d.]+)$/.exec(bar);
    check(bounds && bar.startsWith(model + ' ' + shown + ' ,'), 'range label');
    const [low, high] = bounds.slice(1).map(Number);
    const metrics: Record<string, number> = { aggregateCostUsd: x };
    const result: LeaderboardRow = { model, score: y, preserveSourceNumbers: true, metrics };
    if (key === 'eii') {
      const bill = costs!.find(r => r.model === model);
      const output = tokens!.find(r => r.name === model);
      check(bill && output && output.y === y, 'cost or output series');
      result.low = low;
      result.high = high;
      metrics.outputTokensMillions = output.x;
      parts.forEach((part, j) => {
        metrics[part] = number(row[4 + j]);
        metrics[part + 'Usd'] = bill.parts[j];
      });
    } else {
      if (index) {
        const component = index.find(r => r.model === model)?.metrics;
        check(component && component[key] === +shown && component[key + 'Usd'] === x, 'parent edition or participant');
      }
      metrics.worstRun = low;
      metrics.bestRun = high;
      const extra = key === 'auction' ? ['profitGbp', 'vsBotGbp', 'budgetUsed'] :
        key === 'bargain' ? ['surplus', 'deals', 'dealSurplus'] :
        ['closingNetWorth', 'lateBills', 'unpaidBills', 'penalties'];
      extra.forEach((metric, j) => { metrics[metric] = number(row[3 + j]); });
    }
    return result;
  });
}

function stats(key: Key): Record<string, BoardStat> {
  const common: Record<string, BoardStat> = {
    aggregateCostUsd: { name: 'List price of model calls across all runs', unit: 'usd' },
  };
  if (key === 'eii') {
    common.outputTokensMillions = { name: 'Output tokens across all runs', unit: 'millions' };
    parts.forEach((p, i) => { common[p + 'Usd'] = { name: labels[i] + ' cost across all runs', unit: 'usd' }; });
    return common;
  }
  common.worstRun = { name: 'Lowest run', unit: 'score' };
  common.bestRun = { name: 'Highest run', unit: 'score' };
  if (key === 'auction') return {
    ...common, profitGbp: { name: 'Mean profit in pounds', unit: 'score' },
    vsBotGbp: { name: 'Mean difference against a value bot in the same seat, in pounds', unit: 'score' },
    budgetUsed: { name: 'Budget used', unit: '%' },
  };
  if (key === 'bargain') return {
    ...common, surplus: { name: 'Surplus captured', unit: '%' },
    deals: { name: 'Deals reached where possible', unit: '%' },
    dealSurplus: { name: 'Surplus on deals reached', unit: '%' },
  };
  return {
    ...common, closingNetWorth: { name: 'Mean closing net worth', unit: 'usd' },
    lateBills: { name: 'Mean late bills per run', unit: 'count' },
    unpaidBills: { name: 'Mean unpaid bills per run', unit: 'count' },
    penalties: { name: 'Mean late penalties per run', unit: 'usd' },
  };
}

// The component pages have no edition label. Their reviewed data hashes tie them to the
// 1.0.0 index. Read one page per importer so that the field watch attributes it correctly.
export function multiscalarBoard(key: Key): Leaderboard {
  const url = key === 'eii' ? root : root + key + '-bench/';
  return {
    benchmark: ids[key], url, feed: url,
    terms: 'Multiscalar Intelligence, Economic Intelligence Index 1.0.0, reformatted from ' + url +
      ' under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), https://multiscalar.ai/terms/.',
    stats: stats(key),
    ...(key === 'eii' ? { parts: Object.fromEntries(parts.map((p, i) =>
      [p, { name: labels[i], unit: 'score', better: 'higher' as const }])) } : {}),
    async fetch() {
      return multiscalarRows(key, await fetchText(url, { redirect: 'error' }, 1));
    },
  };
}
