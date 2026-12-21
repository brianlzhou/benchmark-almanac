// Andon now prints totals for the same five businesses. Only profit and ad spend were per business.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { readPublicFiles, requireField, requireText } from '../lib/boards/published-values.ts';
import { tables, text } from '../lib/html.ts';

const PAGE = 'https://andonlabs.com/evals/mmm-bench';
const trials = 5;

function dollars(value: string) {
  requireField(/^-?\$(?:0|[1-9]\d{0,2}(?:,\d{3})*)$/.test(value), 'MMM-Bench dollars');
  const n = Number(value.replace(/[$,]/g, ''));
  requireField(Number.isSafeInteger(n), 'MMM-Bench total');
  return n;
}

export function mmmRows(html: string): LeaderboardRow[] {
  requireText(text(html), ['Make Me a Million-Bench | Andon Labs',
    "Profit leaderboard Totals over the 77 hours across each model's five businesses."]);
  const grids = tables(html).map(t => t.map(r => r.map(c => c.text)));
  function find(header: string) {
    const found = grids.filter(g => g[0]?.join('|') === header);
    requireField(found.length === 1, 'MMM-Bench ' + header);
    return found[0].slice(1);
  }
  const profit = find('|Model|Total profit|Number of sales|Total ad spend');
  const sectors = find('|Software|Goods|Marketplace|Services|Filings|Total');
  requireField(profit.length === 3 && sectors.length === 4 && sectors[3][0] === 'Total', 'MMM-Bench coverage');
  // Match both the amount and the parenthesized sale count to the sector breakdown, in integer cents.
  const revenue = new Map<string, { cents: number; sales: number }>();
  const sums = Array.from({ length: 6 }, () => ({ cents: 0, sales: 0 }));
  for (const [model, ...cells] of sectors) {
    requireField(model && !revenue.has(model) && cells.length === 6, 'MMM-Bench sector rows');
    const amounts = cells.map((cell, i) => {
      const m = /^\$(\d+)(?:\.(\d{2}))? \((\d+)\)$/.exec(cell);
      requireField(m, 'MMM-Bench sector amounts');
      const cents = Number(m[1]) * 100 + Number(m[2] ?? 0), sales = Number(m[3]);
      requireField(Number.isSafeInteger(cents) && Number.isSafeInteger(sales), 'MMM-Bench revenue or sales');
      if (model === 'Total') {
        requireField(cents === sums[i].cents && sales === sums[i].sales, 'MMM-Bench sector sums');
      } else {
        sums[i].cents += cents;
        sums[i].sales += sales;
      }
      return { cents, sales };
    });
    const total = amounts.pop()!;
    requireField(amounts.reduce((sum, a) => sum + a.cents, 0) === total.cents &&
      amounts.reduce((sum, a) => sum + a.sales, 0) === total.sales, 'MMM-Bench sales or revenue total');
    revenue.set(model, total);
  }
  const launch = new Set(['Claude Fable 5.2', 'Gemini 4 Neon', 'GPT-6.2 Astra']);
  return profit.map((row, i) => {
    const [rank, model, totalProfit, count, totalSpend] = row;
    const sales = revenue.get(model);
    requireField(row.length === 5 && rank === String(i + 1) && launch.delete(model) &&
      sales && count === String(sales.sales) && totalSpend.startsWith('$'), 'MMM-Bench model or sales');
    // Keep the reported totals alongside the original whole-dollar averages.
    const profit = dollars(totalProfit), spend = dollars(totalSpend);
    return { model, score: Math.round(profit / trials), trials, metrics: {
      sales: sales.sales, adSpend: Math.round(spend / trials), revenue: sales.cents / 100,
      totalProfit: profit, totalAdSpend: spend,
    } };
  });
}

const board: Leaderboard = {
  benchmark: 'mmm-bench',
  url: PAGE,
  feed: `${PAGE} (prerendered Profit leaderboard & revenue tables)`,
  terms: 'Andon Labs publishes both tables publicly. The page links a privacy policy and robots.txt returned 404 on December 21, 2026.',
  headline: 'We divide total profit and ad spend by five and round to whole dollars per business. Andon Labs ran each business for 77 hours.',
  stats: {
    sales: { name: 'Total sales (5 businesses)', unit: 'count', better: 'higher' },
    revenue: { name: 'Total gross revenue', unit: 'usd', better: 'higher' },
    adSpend: { name: 'Average ad spend', unit: 'usd', better: 'lower' },
    totalProfit: { name: 'Total profit', unit: 'usd', better: 'higher' },
    totalAdSpend: { name: 'Total ad spend', unit: 'usd', better: 'lower' },
  },
  chart: {
    title: 'Gross revenue against average profit',
    x: { key: 'revenue', label: 'Total gross revenue', unit: 'usd', better: 'higher' },
    y: { key: 'score', label: 'Average profit', unit: 'usd', better: 'higher' },
    note: 'Shows each model’s average profit per business against its total gross revenue across five businesses over 77 hours.',
  },
  async fetch() {
    const [html] = await readPublicFiles(PAGE);
    const rows = mmmRows(html);
    // A one-dollar revision can disappear when a total is rounded back to the old average.
    const digest = createHash('sha256').update(JSON.stringify(rows)).digest('hex');
    requireField(digest === '839c0c136458eac72e0c9fe9722b0c96afb06b94ad8a1871dfaf790c3c39f55c', 'MMM-Bench published results');
    return rows;
  },
};

export default board;
