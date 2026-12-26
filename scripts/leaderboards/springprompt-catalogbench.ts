import type { Leaderboard } from './types.ts';
import { tables, type Cell } from '../lib/html.ts';
import { fetchText, today } from '../lib/util.ts';
import { parseHumanDate } from '../lib/boards/lb-sa-html-util.ts';
import { agrees, check, download, join, link, number, row, selectTable, source, stats, study, zero, type Fields, type Measure } from '../lib/boards/spring-prompt.ts';

export const fields: Fields = {
  pass_rate: ['passRate', 'publish-ready listings', '% of products', 'higher'],
  reliable_rate: ['score', 'reliably publish-ready', '% of products', 'higher', 'optional'],
  quality_score: ['qualityScore', 'content quality', '% of checks', 'higher'],
  unsupported_claims_per_product: ['claimsPerProduct', 'unsupported claims', 'claims per product', 'lower'],
  failed_outputs: ['failedOutputs', 'failed outputs', '% of products', 'lower'],
  compliance_flags: ['claimsToCheck', 'claims to check', '% of products', 'lower', 'optional'],
  'fail.claims': ['unsupportedClaims', 'unsupported claims', '% of products', 'lower'],
  'fail.attributes': ['wrongAttributes', 'wrong attributes', '% of products', 'lower'],
  'fail.uk_info': ['missingUKInfo', 'missing UK information', '% of products', 'lower'],
  'fail.channel_rules': ['brokenChannelRules', 'channel rules broken', '% of products', 'lower'],
  'fail.category': ['wrongCategory', 'wrong category or variant', '% of products', 'lower'],
  'fail.findability': ['notFindable', 'not findable', '% of products', 'lower'],
  decision_accuracy: ['decisionAccuracy', 'decision accuracy', '% of decisions', 'higher'],
  field_accuracy: ['fieldAccuracy', 'field accuracy', '% of missing fields', 'higher'],
  invented_rate: ['inventedRate', 'invented values', '% of filled values', 'lower'],
  mismatch_recall: ['mismatchRecall', 'conflicts caught', '% of conflicts', 'higher'],
  compliance_rate: ['complianceRate', 'channel compliance', '% of products', 'higher'],
  cost_per_product: ['cost', 'cost per product', 'US dollars', 'lower'],
  seconds_per_product: ['responseTime', 'time per product', 'seconds', 'lower'],
  tokens_per_product: ['tokens', 'output tokens per product', 'tokens', 'lower', 'optional'],
};

const salesFields = Object.fromEntries(Object.entries(fields).filter(([key]) =>
  ['pass_rate', 'reliable_rate', 'quality_score', 'unsupported_claims_per_product', 'failed_outputs', 'compliance_flags'].includes(key) || key.startsWith('fail.')));
const schema = {
  '': { title: 'CatalogBench', fields },
  marketing: { title: 'CatalogBench (sales brief)', fields: salesFields },
};
const header = '#|Model|Publish-ready listings % of products, higher is better|Reliably publish-ready, factual brief % of products|' +
  'Publish-ready, sales brief % of products|Cost per 10,000 products US dollars|Cost per 1,000 accepted listings US dollars|' +
  'Unsupported claims % of products|Claims to check % of products|Failed outputs % of products|' +
  'Publish-ready, run to run % of products, lowest to highest of 3|Response time seconds per product, mean';
const prices = 'Model and setting|Mean pass rate|USD per 1,000 accepted listings|Run date';

// Failure tooltips give counts for the factual runs. An unlisted cause is not a published zero.
const causes = new Map([
  ['reply cut off at the token limit', 'tokenLimitFailures'],
  ['provider error after retries', 'providerFailures'],
  ['invalid JSON', 'invalidJson'],
  ['invalid JSON (raw line breaks inside text)', 'invalidJsonLineBreaks'],
]);
export function failures(model: Cell, v: Record<string, number>, runs: number) {
  const flags = [...model.html.matchAll(/<a\b(?=[^>]*\bclass="flag")[^>]*\btitle="([^"]+)"[^>]*>Failed outputs<\/a>/g)];
  check(flags.length === (v.failedOutputs > 0 ? 1 : 0), 'catalog failure flag');
  if (!flags.length) return;
  // One-run observations have a separate column schema and currently report no factual failures.
  check(runs === 3, 'single-run failure breakdown');
  let total = 0;
  for (const detail of flags[0][1].split('; ')) {
    const count = detail.match(/^(.+): (\d+) of (\d+) attempts$/);
    const key = count && causes.get(count[1]);
    check(count && key && !Object.hasOwn(v, key) && +count[2] > 0 && +count[3] === 56 * runs, 'catalog failure cause');
    v[key] = +count[2];
    v.failureAttempts = +count[3];
    total += v[key];
  }
  check(Math.abs(100 * total / v.failureAttempts - v.failedOutputs) <= 0.005001, 'catalog failure count');
}

function columns(definitions: Fields): Measure[] {
  return Object.values(definitions).map(([key, label, unit, direction]): Measure => {
    const title = key === 'claimsPerProduct' ? 'Unsupported claims per product' : label[0].toUpperCase() + label.slice(1);
    return [key, title, title + ' (' + unit + ').', unit.startsWith('%') ? '%' : unit, direction, key === 'passRate' ? 'score' : 'stat'];
  });
}

async function capture(resolve: (name: string) => string | undefined, retrieved: string) {
  const { release, scopes } = await download(board, 'catalogbench', schema,
    'The headline counts products that pass all three factual runs. The sales brief and the single-run results have separate tables.');
  // The ordinary pass-rate view includes the one-run result. A dash in the reliability column is meaningful.
  const grids = tables(await fetchText(board.url + '?metric=pass_rate&settings=all', { credentials: 'omit', redirect: 'error' }));
  const matched = join(selectTable(grids, header), scopes[''], 'passRate');
  const costs = new Map<string, string[]>();
  for (const cells of selectTable(grids, prices)) {
    const { slug, label } = link(cells[0]);
    const day = parseHumanDate(cells[3]?.text);
    const key = JSON.stringify([slug, label, day]);
    check(cells.length === 4 && day && !costs.has(key), 'duplicate or undated accepted cost');
    costs.set(key, cells.map(c => c.text));
  }
  const sales = new Set(scopes.marketing.groups);
  let priced = 0, ranges = 0;
  for (const { g, cells, modelCell } of matched) {
    const v = g.v, key = JSON.stringify([g.slug, g.label, g.date]);
    const price = costs.get(key);
    check(price && agrees(price[1], v.passRate) && cells.length === 12 && agrees(cells[3], v.score) &&
      (g.repeats === 3) === (v.score !== undefined), 'factual date or reliability for ' + g.label);
    costs.delete(key);
    const possible = [...sales].filter(s => s.slug === g.slug && s.label === g.label && s.repeats === g.repeats &&
      agrees(cells[4], s.v.score));
    check(possible.length === 1, 'sales brief ambiguity for ' + g.label);
    const sale = possible[0];
    sales.delete(sale);
    const later = (g.slug === 'google-gemini-4-carbon' && g.date === '2026-11-10' && sale.date === '2026-11-11') ||
      (g.slug === 'alibaba-qwen4-35b-a3b' && g.date === '2026-12-04' && sale.date === '2026-12-05');
    check((g.date === sale.date || later) && (sale.v.score !== undefined) === (g.repeats === 3), 'sales date or sample');
    if (sale.v.score !== undefined) v.salesBrief = sale.v.score;
    check(agrees(cells[5], v.cost * 10000) && agrees(cells[7], v.unsupportedClaims) &&
      agrees(cells[8], v.claimsToCheck) && agrees(cells[9], v.failedOutputs), 'catalog measures for ' + g.label);
    failures(modelCell, v, g.repeats);
    v.costPer10k = number(cells[5])!;
    if (price[2].startsWith('$')) {
      check(price[2] === cells[6] && v.passRate > 0, 'accepted cost');
      v.costPer1kAccepted = number(cells[6])!;
      priced++;
    } else {
      check(cells[6] === '–', 'unmatched accepted price');
      if (price[2] === 'No matching cost record') check(v.cost === 0, 'unmatched product price');
      else if (price[2] === 'No accepted listings') check(v.passRate === 0, 'accepted products');
      else check(price[2] === 'Failed-call costs incomplete', 'accepted-cost status');
    }
    // Both MiniMax rows currently show the November timing and range. The dated JSON gives
    // 32.0 seconds and 63.09% mean for October. Its displayed 0–0 range cannot describe that mean.
    const copied = g.slug === 'minimax-minimax-m3-1-flash' && g.date === '2026-10-19' &&
      v.responseTime === 32 && v.passRate === 63.09 && cells[10] === '0.0–0.0%' && cells[11] === '25.2 s';
    if (copied) continue;
    check(cells[11] === '–' || agrees(cells[11].replace(/ s$/, ''), v.responseTime), 'response time for ' + g.label);
    if (cells[10] !== '–') {
      const span = cells[10].match(/^([\d.]+)–([\d.]+)%$/);
      check(g.repeats === 3 && span && +span[1] >= 0 && +span[2] <= 100 && +span[1] <= +span[2] &&
        +span[1] <= v.passRate + 0.051 && +span[2] >= v.passRate - 0.051, 'invalid three-run range');
      v.minimumPassRate = +span[1];
      v.maximumPassRate = +span[2];
      ranges++;
    }
  }
  check(!costs.size && !sales.size && priced >= 30 && ranges >= 25, 'catalog HTML coverage');
  const factual = scopes[''].groups;
  const rows = factual.filter(g => g.repeats === 3).map(g => ({ ...row(g, '2026-10-19'), trials: 3 }));
  const single = factual.filter(g => g.repeats === 1);
  check(single.length && factual.filter(g => g.v.tokens).length >= 24, 'catalog samples or tokens');
  check([factual, scopes.marketing.groups].every(list => list.filter(g => g.v.claimsToCheck !== undefined).length >= 44),
    'lost catalog compliance flags');
  const singleFields = Object.fromEntries(Object.entries(fields).filter(([k]) => k !== 'reliable_rate'));
  const one = study(board, release, retrieved, 'spring-single-factual', 'Factual brief with a single run',
    'These results cover 56 products and one run. Three-run reliability is unavailable.',
    [...columns(singleFields), ['costPer10k', 'Cost per 10,000 products', 'The displayed generation cost.', 'USD', 'lower'],
      ['costPer1kAccepted', 'Cost per 1,000 accepted listings', 'The publisher uses the mean pass rate.', 'USD', 'lower']],
    single, resolve);
  const marketing = study(board, release, retrieved, 'spring-sales-brief', 'Sales brief results',
    'The score gives the ordinary pass rate across 56 products. Reliability requires three runs. Each row uses the sales brief date.',
    columns(salesFields), scopes.marketing.groups, resolve);
  return { rows, tables: { [board.benchmark]: [one, marketing] } };
}

const board: Leaderboard = {
  ...source('catalogbench'),
  chart: {
    title: 'Publish-ready rate against cost',
    x: { key: 'costPer10k', label: 'Cost per 10,000 products', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Reliably publish-ready', unit: '%', better: 'higher' },
    note: 'The percentage of 56 products that passed all three factual runs against the generation cost per 10,000 products.',
  },
  parts: { salesBrief: { name: 'Reliably publish-ready, sales brief', group: 'Brief', note: 'The sales table gives the date of this separate test.' } },
  stats: {
    ...stats(fields), reportedZeroCost: zero,
    claimsPerProduct: { name: 'Unsupported claims per product', unit: 'score', better: 'lower' },
    costPer10k: { name: 'Cost per 10,000 products', unit: 'usd', better: 'lower', note: 'A zero can indicate no matching cost record.' },
    costPer1kAccepted: { name: 'Cost per 1,000 accepted listings', unit: 'usd', better: 'lower' },
    tokenLimitFailures: { name: 'Replies cut off at the token limit', unit: 'count', better: 'lower' },
    providerFailures: { name: 'Provider errors after retries', unit: 'count', better: 'lower' },
    invalidJson: { name: 'Invalid JSON', unit: 'count', better: 'lower', note: 'The publisher counts raw line breaks separately.' },
    invalidJsonLineBreaks: { name: 'Invalid JSON with raw line breaks', unit: 'count', better: 'lower' },
    failureAttempts: { name: 'Attempts in the failure breakdown', unit: 'count' },
    minimumPassRate: { name: 'Lowest single-run pass rate', unit: '%', better: 'higher' },
    maximumPassRate: { name: 'Highest single-run pass rate', unit: '%', better: 'higher' },
  },
  fetchWithTables: capture,
  async fetch() { return (await capture(() => undefined, today())).rows; },
};
export default board;
