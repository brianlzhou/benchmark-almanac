// The price schedule is the benchmark team's basis for the reported costs. It is not a live tariff feed.
// A model's total covers the eight judged runs. "All runs" includes additional runs on those tasks.
import type { BoardStat } from '../../leaderboards/types.ts';
import { tables, text, type Cell } from '../html.ts';

export const tasks = {
  llava: 'LLaVA', yoco: 'YOCO', nanochat: 'NanoChat', bagel_sft: 'BAGEL SFT',
  r3: 'R3', '3dgs': '3DGS', slime_grpo: 'Slime GRPO', slime_opd: 'Slime OPD',
};
export type Numbers = Record<string, number>;

export function requireInfra(condition: unknown, label: string): asserts condition {
  if (!condition) throw new Error('Check RSI-Infra Bench Preview ' + label);
}

function checkCurrency(s: string) {
  requireInfra(/^\$(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s), 'currency ' + s);
}

export function readNumber(s: string, unit = ''): number {
  if (unit === '$') checkCurrency(s);
  const value = unit === '$' ? s.replace(/^\$(?=\d)/, '').replace(/,(?=\d{3}(?:,|\.|$))/g, '')
    : unit ? s.slice(0, -unit.length).trim() : s;
  requireInfra((unit === '$' ? s.startsWith('$') : s.endsWith(unit)) && /^\d+(?:\.\d+)?$/.test(value) &&
    Number.isFinite(Number(value)), 'number ' + s);
  return Number(value);
}

const prices = {
  priceIn: 'Input price', priceOut: 'Output price', priceCacheHit: 'Cache hit price',
  priceWriteShort: 'Short cache write price', priceWriteLong: 'Long cache write price',
};
export const costStats: Record<string, BoardStat> = {
  cost: { name: 'API cost for eight tasks', unit: 'usd', better: 'lower',
    note: 'The price schedule identifies estimates and list prices. The MiniMax M4 cost uses the published list price.' },
  meanTaskCost: { name: 'Mean API cost per task', unit: 'usd', better: 'lower' },
  allRunsCost: { name: 'API cost of all runs', unit: 'usd', note: 'This includes runs outside the eight scored results.' },
  allRuns: { name: 'All runs', unit: 'count' },
  priceThreshold: { name: 'Long prompt price threshold', unit: 'tokens' },
};
for (const [key, name] of Object.entries(prices)) {
  costStats[key] = { name, unit: 'usd-per-mtok', note: 'The benchmark team reports this rate for the evaluation.' };
  costStats[key + 'LongPrompt'] = { name: name + ' for long prompts', unit: 'usd-per-mtok',
    note: 'This rate applies above the listed prompt threshold.' };
}

function priceRow(row: Cell[]): Numbers {
  const metrics: Numbers = {};
  const [, input, hit, write, output] = row.map(c => c.text.replace(/ \(est\.\)$/, ''));
  const first = input.match(/^(\$[\d.]+)(?: \(>(\d+)K: (\$[\d.]+)\))?$/);
  requireInfra(first, 'input price');
  metrics.priceIn = readNumber(first[1], '$');
  if (first[2]) {
    metrics.priceThreshold = readNumber(first[2]) * 1000;
    metrics.priceInLongPrompt = readNumber(first[3], '$');
  }
  for (const [key, cell] of [['priceCacheHit', hit], ['priceOut', output]]) {
    const rate = cell.match(/^(\$[\d.]+)(?: \((\$[\d.]+)\))?$/);
    requireInfra(rate && !!rate[2] === !!first[2], key);
    metrics[key] = readNumber(rate[1], '$');
    if (rate[2]) metrics[key + 'LongPrompt'] = readNumber(rate[2], '$');
  }
  // A dash and "included in input" do not give a separate write price.
  if (!['—', 'included in input', 'not charged'].includes(write)) {
    const rate = write.match(/^(\$[\d.]+) \/ (\$[\d.]+|—)(?: \((\$[\d.]+) \/ (\$[\d.]+)\))?$/);
    requireInfra(rate && (!rate[3] || first[2]), 'cache write price');
    metrics.priceWriteShort = readNumber(rate[1], '$');
    if (rate[2] !== '—') metrics.priceWriteLong = readNumber(rate[2], '$');
    if (rate[3]) {
      metrics.priceWriteShortLongPrompt = readNumber(rate[3], '$');
      metrics.priceWriteLongLongPrompt = readNumber(rate[4], '$');
    }
  }
  return metrics;
}

export interface CostRun { id: string; model: string; short: string; estimate: boolean }
export interface Costs { total: number; metrics: Numbers; note?: string }

export function costRows(html: string, runs: CostRun[]) {
  const [table, rateTable, extra] = tables(html);
  const tasksByName = new Map(Object.entries(tasks).map(([id, label]) => [label, id]));
  const names = [...tasksByName.keys(), 'Total', 'Input tokens', 'Cache hit', 'Output tokens', 'All runs'];
  const fields = new Map(table?.slice(1).map(r => [r[0].text, r]));
  const headers = table?.[0].map(c => c.text);
  requireInfra(!extra && headers?.[0] === 'Task' && table.length === names.length + 1 &&
    names.every(n => fields.get(n)?.length === headers.length), 'cost fields');
  requireInfra(rateTable?.[0].map(c => c.text).join('|') === 'Model|Input|Cache hit|Cache write (short / long TTL)|Output|Source' &&
    rateTable.length === headers.length && rateTable.every(r => r.length === 6), 'price schedule');
  const rates = new Map(rateTable.slice(1).map(r => [r[0].text, r]));
  const bars = [...html.matchAll(/<div class="bar" id="m-([a-z0-9-]+)"><span>(.*?)<\/span><div class="tr">.*?<\/div><b>(\$[\d.,]+)<small>(\$[\d.,]+) \/ task<\/small><\/b>/gs)];
  requireInfra(bars.length === headers.length - 1 && rates.size === bars.length, 'API cost summaries');
  const byId = new Map<string, Costs>();
  // Cost columns use short names and a different order. Cross-check each task's link with its model ID.
  for (let col = 1; col < headers.length; col++) {
    const value = (label: string) => fields.get(label)![col].text;
    const name = headers[col];
    const matches = runs.filter(r => r.short === name);
    requireInfra(matches.length === 1 && !byId.has(matches[0].id), 'cost identity ' + name);
    const { model, id, estimate } = matches[0];
    const rate = rates.get(model);
    const bar = bars.filter(b => b[1] === id);
    requireInfra(rate && bar.length === 1 && text(bar[0][2]) === name + (estimate ? ' est.' : '') &&
      bar[0][3] === value('Total') && rate[1].text.includes('(est.)') === estimate, 'cost basis ' + name);
    const total = readNumber(value('Total'), '$');
    const all = value('All runs').match(/^(\$[\d.,]+) (\d+) runs$/);
    requireInfra(all && Number(all[2]) >= tasksByName.size, 'all runs ' + name);
    const metrics: Numbers = {
      inputTokens: readNumber(value('Input tokens'), ' M') * 1e6, outputTokens: readNumber(value('Output tokens'), ' M') * 1e6,
      cacheHit: readNumber(value('Cache hit'), '%'), meanTaskCost: readNumber(bar[0][4], '$'),
      allRunsCost: readNumber(all[1], '$'), allRuns: Number(all[2]), ...priceRow(rate),
    };
    requireInfra(total > 0 && metrics.allRunsCost >= total && metrics.cacheHit <= 100, 'cost totals ' + name);
    // M4 has no task traces. Its eight cost links lead to its model summary.
    // The task links in both tables identify each row independently.
    const m4 = id === 'm4' || model === 'MiniMax M4';
    if (m4) {
      requireInfra(id === 'm4' && model === 'MiniMax M4' && name === model && !estimate &&
        rate[5].html.startsWith('<a href="https://platform.minimax.io/docs/pricing/overview" ') &&
        /^MiniMax Standard list price; checked [A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(rate[5].text) &&
        rate.slice(1, 5).map(c => c.text).join('|') === '$0.80|$0.05|—|$3.10', 'MiniMax M4 price source');
      requireInfra(metrics.allRuns === tasksByName.size && metrics.allRunsCost === total &&
        metrics.meanTaskCost * tasksByName.size === total, 'MiniMax M4 cost basis');
    }
    let sum = 0;
    let tolerance = 0;
    for (const [label, task] of tasksByName) {
      const row = fields.get(label)!;
      const c = row[col];
      requireInfra(m4
        ? row[0].html === '<a href="' + task + '.html">' + label + '</a>' && c.html === '<a href="m-m4.html">' + c.text + '</a>'
        : c.html.includes('href="t-' + task + '-' + id + '.html"'), 'task cost identity ' + name);
      metrics[task + 'Cost'] = readNumber(c.text, '$');
      sum += metrics[task + 'Cost'];
      tolerance += 0.5 * 10 ** -(c.text.split('.')[1]?.length ?? 0);
    }
    tolerance += 0.5 * 10 ** -(value('Total').split('.')[1]?.length ?? 0);
    requireInfra(Math.abs(sum - total) <= tolerance + 1e-8, 'rounded task cost sum ' + name);
    const source = rate[5].text;
    requireInfra(!estimate || (model === 'GLM-5.4' && source.includes('GLM-5.3')), 'estimation method ' + name);
    // The December 23 table replaced the GLM-5.3 estimate with Z.ai's standard list price.
    if (model === 'GLM-5.4' && !estimate) {
      requireInfra(rate[5].html.includes('href="https://docs.z.ai/guides/overview/pricing"') &&
        /^Z\.ai Standard list price; checked [A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(source), 'GLM-5.4 price source');
    }
    const note = source.includes('Token Plan subscription') ? 'List prices for a subscription run'
      : source.includes('peak-hour') ? 'Peak-hour prices'
      : source.includes('promotion') ? 'List prices without promotion' : undefined;
    byId.set(id, { total, metrics, note });
  }
  return byId;
}
