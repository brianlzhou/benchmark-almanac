import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.13209';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'gpt-4.1-nano': 'gpt-4-1-nano',
  'gpt-4.1-mini': 'gpt-4-1-mini',
  'gpt-4.1': 'gpt-4-1',
  'o4-mini': 'o4-mini',
  o3: 'o3',
};

export default {
  benchmark: 'lemonadebench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from LemonadeBench (arXiv:2602.13209, Tables 1 and 3), available under the arXiv perpetual non-exclusive license.',
  costPer: 'run',
  stats: {
    customers: { name: 'Total Customers', unit: 'count', better: 'higher' },
    avg_price: { name: 'Average Price', unit: 'usd' },
    revenue: { name: 'Total Revenue', unit: 'usd', better: 'higher' },
    hours_open: { name: 'Hours Open', unit: 'hours' },
    stockout_days: { name: 'Stockout Days', unit: 'count', better: 'lower' },
    rev_per_customer: { name: 'Profit per Customer', unit: 'usd', better: 'higher' },
    runtime: { name: 'Run Time', unit: 'seconds', better: 'lower' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl1 = tables.find(
      (t) =>
        /Table 1:/i.test(t.caption) &&
        t.rows.some((r) => /^gpt-4\.1-nano$/i.test(r[0] ?? '')),
    );
    const tbl3 = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => /^gpt-4\.1-nano$/i.test(r[0] ?? '')),
    );
    if (!tbl1) throw new Error('lemonadebench: Table 1 not found');

    const comp = new Map<string, { time: number; apiCost: number }>();
    if (tbl3) {
      for (const r of tbl3.rows) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
        if (nums.length < 11) continue;
        comp.set(raw, { time: nums[nums.length - 2], apiCost: nums[nums.length - 1] });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tbl1.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const profit = firstNum(r[1]);
      const customers = firstNum(r[2]);
      const avgPrice = firstNum(r[3]);
      const revenue = firstNum(r[4]);
      const hoursOpen = firstNum(r[5]);
      const stockoutDays = firstNum(r[6]);
      const revPerCustomer = firstNum(r[7]);
      if (
        profit === undefined ||
        customers === undefined ||
        avgPrice === undefined ||
        revenue === undefined ||
        hoursOpen === undefined ||
        stockoutDays === undefined ||
        revPerCustomer === undefined
      ) {
        continue;
      }
      const c = comp.get(raw);
      const metrics: Record<string, number> = {
        customers,
        avg_price: avgPrice,
        revenue,
        hours_open: hoursOpen,
        stockout_days: stockoutDays,
        rev_per_customer: revPerCustomer,
      };
      if (c) metrics.runtime = c.time;

      rows.push({
        model: raw,
        score: profit,
        ...(c ? { cost: c.apiCost } : {}),
        metrics,
      });
    }
    if (rows.length !== 5) throw new Error(`lemonadebench: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
