import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.10971';

export default {
  benchmark: 'ai-trader',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AI-Trader (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  headline: 'AI-Trader unweighted mean cumulative return (%) across U.S. stocks, A-shares, and cryptocurrencies from Table 1, with per-market cumulative returns in parts and Sortino ratios, volatility, and maximum drawdown magnitude in stats.',
  parts: {
    usMarket: { name: 'U.S. Stocks (Hourly)', group: 'Market' },
    aShare: { name: 'A-Share Stocks (Daily)', group: 'Market' },
    crypto: { name: 'Cryptocurrencies (Daily)', group: 'Market' },
  },
  stats: {
    meanSortino: { name: 'Mean Sortino Ratio', unit: 'score', better: 'higher' },
    meanVolatility: { name: 'Mean Volatility', unit: '%', better: 'lower' },
    meanMaxDrawdown: { name: 'Mean Max Drawdown Magnitude', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Performance Metrics Across Markets/i.test(x.caption));
    if (!t) throw new Error('ai-trader: Table 1 not found');

    const header = t.rows[0] ?? [];
    const rows: LeaderboardRow[] = [];
    for (let c = 2; c < header.length; c++) {
      const raw = (header[c] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const crs: Record<string, number> = {};
      const srs: number[] = [];
      const vols: number[] = [];
      const mdds: number[] = [];
      for (const r of t.rows.slice(1)) {
        const mkt = (r[0] ?? '').trim();
        const met = (r[1] ?? '').trim();
        const v = firstNum(r[c]);
        if (v === undefined) continue;
        const mktKey = /U\.S\./i.test(mkt) ? 'usMarket' : /A-Share/i.test(mkt) ? 'aShare' : /Crypto/i.test(mkt) ? 'crypto' : '';
        if (!mktKey) continue;
        if (/^CR\b/i.test(met)) crs[mktKey] = round(v, 2);
        else if (/^SR\b/i.test(met)) srs.push(v);
        else if (/^Vol\b/i.test(met)) vols.push(v);
        else if (/^MDD\b/i.test(met)) mdds.push(Math.abs(v));
      }
      const crVals = [crs.usMarket, crs.aShare, crs.crypto].filter((x): x is number => x !== undefined);
      if (crVals.length !== 3) continue;
      const metrics: Record<string, number> = {
        usMarket: crs.usMarket,
        aShare: crs.aShare,
        crypto: crs.crypto,
      };
      if (srs.length === 3) metrics.meanSortino = round(srs.reduce((a, b) => a + b, 0) / 3, 2);
      if (vols.length === 3) metrics.meanVolatility = round(vols.reduce((a, b) => a + b, 0) / 3, 2);
      if (mdds.length === 3) metrics.meanMaxDrawdown = round(mdds.reduce((a, b) => a + b, 0) / 3, 2);
      rows.push({
        model: guardSnapshot(raw),
        score: round(crVals.reduce((a, b) => a + b, 0) / 3, 2),
        metrics,
      });
    }
    if (rows.length < 6) throw new Error(`ai-trader: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
