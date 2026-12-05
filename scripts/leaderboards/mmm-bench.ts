// Make Me a Million-Bench (MMM-Bench, Andon Labs): frontier agents run 5 real-world businesses each on Pion for 77
// hours with $1,000 starting capital per business, competing to maximize profit. The prerendered page at
// andonlabs.com/evals/mmm-bench publishes the "Profit leaderboard" HTML table (Model, Average profit, Number of sales,
// Average ad spend) and a second HTML table with total gross revenue by sector. Headline is average profit per
// business in USD (higher is better), with total sales, total gross revenue, and average ad spend in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const PAGE = 'https://andonlabs.com/evals/mmm-bench';

function parseUsd(raw: string): number {
  const s = raw.replace(/\([^)]*\)/g, '').replace(/[$,\s]/g, '').replace(/[−–—]/g, '-');
  return Number(s);
}

const board: Leaderboard = {
  benchmark: 'mmm-bench',
  url: PAGE,
  feed: `${PAGE} (prerendered Profit leaderboard & revenue tables)`,
  terms: 'andonlabs.com publishes the Make Me a Million-Bench leaderboard tables on a public page with no terms restricting automated reading.',
  stats: {
    sales: { name: 'Total sales (5 businesses)', unit: 'count', better: 'higher' },
    revenue: { name: 'Total gross revenue', unit: 'usd', better: 'higher' },
    adSpend: { name: 'Average ad spend', unit: 'usd', better: 'lower' },
  },
  chart: {
    title: 'Gross revenue against average profit',
    x: { key: 'revenue', label: 'Total gross revenue', unit: 'usd', better: 'higher' },
    y: { key: 'score', label: 'Average profit', unit: 'usd', better: 'higher' },
    note: 'Shows each model’s average profit per business against its total gross revenue across five businesses over 77 hours.',
  },
  async fetch() {
    const html = await fetchText(PAGE);
    const tbls = tables(html);
    const profitTbl = tbls.find((t) => t[0]?.some((c) => /average profit/i.test(c.text)));
    if (!profitTbl) throw new Error('MMM-Bench profit leaderboard table not found');
    const revTbl = tbls.find(
      (t) => t[0]?.some((c) => /^software$/i.test(c.text)) && t[0]?.some((c) => /^total$/i.test(c.text)),
    );
    const revByModel = new Map<string, number>();
    if (revTbl) {
      const totalIdx = revTbl[0].findIndex((c) => /^total$/i.test(c.text));
      for (const r of revTbl.slice(1)) {
        const name = r[0]?.text.trim();
        if (!name || /^total$/i.test(name)) continue;
        const rev = parseUsd(r[totalIdx]?.text ?? '');
        if (Number.isFinite(rev)) revByModel.set(name.toLowerCase(), Math.round(rev * 100) / 100);
      }
    }

    const head = profitTbl[0].map((c) => c.text);
    const modelIdx = head.findIndex((h) => /^model$/i.test(h));
    const profitIdx = head.findIndex((h) => /average profit/i.test(h));
    const salesIdx = head.findIndex((h) => /number of sales/i.test(h));
    const adIdx = head.findIndex((h) => /average ad spend/i.test(h));

    const out: LeaderboardRow[] = [];
    for (const r of profitTbl.slice(1)) {
      const model = r[modelIdx]?.text.trim();
      if (!model) continue;
      const score = parseUsd(r[profitIdx]?.text ?? '');
      if (!Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      if (salesIdx >= 0) {
        const s = Number(r[salesIdx]?.text.replace(/[^\d.-]/g, ''));
        if (Number.isFinite(s)) metrics.sales = s;
      }
      if (adIdx >= 0) {
        const a = parseUsd(r[adIdx]?.text ?? '');
        if (Number.isFinite(a)) metrics.adSpend = a;
      }
      const rev = revByModel.get(model.toLowerCase());
      if (rev !== undefined) metrics.revenue = rev;
      out.push({ model, score, trials: 5, metrics });
    }
    if (out.length < 3) throw new Error(`MMM-Bench table has only ${out.length} rows`);
    return out;
  },
};

export default board;
