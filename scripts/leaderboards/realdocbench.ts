// RealDocBench (Extend): end-to-end document Q&A field accuracy across regulated domains, plus cost, latency and layout F1.
// Reads the public HTML tables on https://www.extend.ai/resources/realdocbench.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text as htmlText } from '../lib/html.ts';

const URL = 'https://www.extend.ai/resources/realdocbench';

function cleanParserName(raw: string): string {
  return raw
    .replace(/^\d{2}\s+/, '')
    .replace(/\s+#\d+$/, '')
    .replace(/\s*\(Parse 2\.0\)/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const normKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

function parseNum(s: string): number | undefined {
  const m = s.match(/([\d.]+)/);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

const board: Leaderboard = {
  benchmark: 'realdocbench',
  url: URL,
  feed: URL,
  terms: 'Published on Extend public RealDocBench benchmark page.',
  parts: {
    financialServices: { name: 'Financial services', group: 'Domain', unit: '%', better: 'higher' },
    realEstate: { name: 'Real estate', group: 'Domain', unit: '%', better: 'higher' },
    logistics: { name: 'Logistics', group: 'Domain', unit: '%', better: 'higher' },
    healthcare: { name: 'Healthcare', group: 'Domain', unit: '%', better: 'higher' },
  },
  stats: {
    latencySeconds: { name: 'Latency per page', unit: 'seconds', better: 'lower' },
    layoutF1: { name: 'Layout adjusted F1', unit: 'score', better: 'higher', note: 'Box-level adjusted F1 on the 1,500-page layout track.' },
    cost: { name: 'Cost per page', unit: 'usd', better: 'lower' },
  },
  chart: {
    title: 'Document Q&A accuracy vs cost per page',
    x: { key: 'cost', label: 'Cost per page', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Document Q&A accuracy', unit: '%', better: 'higher' },
    note: 'End-to-end Document Q&A accuracy against parsing cost per page.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tables = [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].map((m) => m[0]);

    const parseRows = (tbl: string) =>
      [...tbl.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) =>
        [...m[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => htmlText(c[1])),
      );

    // Find domain breakdown table (Parser, Document Q&A, Financial services, Real estate, Logistics, Healthcare)
    const domainTbl = tables.find((t) => /Document Q&A/i.test(t) && /Financial services/i.test(t) && /Healthcare/i.test(t));
    if (!domainTbl) throw new Error('RealDocBench: missing domain breakdown table');

    // Optional cost/page, latency/page, and layout adjusted F1 tables
    const costMap = new Map<string, number>();
    const costTbl = tables.find((t) => /Cost\/page/i.test(t));
    if (costTbl) {
      for (const cells of parseRows(costTbl).slice(1)) {
        if (cells.length < 3) continue;
        const c = parseNum(cells[2]);
        if (c !== undefined) costMap.set(normKey(cleanParserName(cells[0])), c);
      }
    }

    const latMap = new Map<string, number>();
    const latTbl = tables.find((t) => /Latency\/page/i.test(t));
    if (latTbl) {
      for (const cells of parseRows(latTbl).slice(1)) {
        if (cells.length < 3) continue;
        const l = parseNum(cells[2]);
        if (l !== undefined) latMap.set(normKey(cleanParserName(cells[0])), l);
      }
    }

    const f1Map = new Map<string, number>();
    const f1Tbl = tables.find((t) => /Adjusted F1/i.test(t));
    if (f1Tbl) {
      for (const cells of parseRows(f1Tbl).slice(1)) {
        if (cells.length < 3) continue;
        const f1 = parseNum(cells[2]);
        if (f1 !== undefined) f1Map.set(normKey(cleanParserName(cells[1])), f1);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const cells of parseRows(domainTbl).slice(1)) {
      if (cells.length < 6) continue;
      const model = cleanParserName(cells[0]);
      const score = parseNum(cells[1]);
      if (!model || score === undefined) continue;
      const k = normKey(model);
      const metrics: Record<string, number> = {};
      const fin = parseNum(cells[2]);
      const re = parseNum(cells[3]);
      const log = parseNum(cells[4]);
      const hc = parseNum(cells[5]);
      if (fin !== undefined) metrics.financialServices = fin;
      if (re !== undefined) metrics.realEstate = re;
      if (log !== undefined) metrics.logistics = log;
      if (hc !== undefined) metrics.healthcare = hc;
      const lat = latMap.get(k);
      if (lat !== undefined) metrics.latencySeconds = lat;
      const f1 = f1Map.get(k);
      if (f1 !== undefined) metrics.layoutF1 = f1;
      const cost = costMap.get(k);

      rows.push({
        model,
        score,
        ...(cost !== undefined ? { cost } : {}),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`RealDocBench: expected at least 10 parser rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
