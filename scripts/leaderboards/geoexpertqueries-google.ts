// GeoExpertQueries (Google Research) results from Tables 4, 5, and 9 (T3, T4, T8) of arXiv:2610.15750.
// Headline is test-set accuracy (%, mean over 3 runs) with standard deviation in metrics.std, four domain
// breakdown parts from Table 5 (for tool-enabled settings), and mean per-query USD cost from Table 9.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2610.15750';
const HTML = 'https://arxiv.org/html/2610.15750';

const MODEL_MAP: Record<string, string> = {
  '3.1P': 'Gemini 3.1 Pro',
  '3.8F': 'Gemini 3.8 Flash',
};

function parseMeanStd(cell: string): { mean: number; std: number } {
  const m = cell.replace(/\s+/g, ' ').match(/(-?\d+(?:\.\d+)?)\s*(?:\\pm|±)\s*(\d+(?:\.\d+)?)/);
  if (!m) throw new Error(`Unexpected mean/std cell: ${cell}`);
  return { mean: Number(m[1]), std: Number(m[2]) };
}

function parseUsd(cell: string): number {
  const m = cell.replace(/\s+/g, '').match(/^\$?(\d+(?:\.\d+)?)$/);
  if (!m) throw new Error(`Unexpected cost cell: ${cell}`);
  return Number(m[1]);
}

const board: Leaderboard = {
  benchmark: 'geoexpertqueries-google',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Tables 4, 5, and 9)`,
  terms: PAPER_TERMS,
  parts: {
    crisisResilience: { name: 'Crisis resilience (35)', group: 'Domain' },
    publicHealth: { name: 'Public health (17)', group: 'Domain' },
    siteSelection: { name: 'Site selection (20)', group: 'Domain' },
    operational: { name: 'Operational (4)', group: 'Domain' },
  },
  aliases: {
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'Gemini 3.8 Flash': 'gemini-3-8-flash',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const tMain = tables.find(
      (g) => g[0]?.[0] === 'Benchmark' && g.some((r) => r[0] === 'GeoExpertQueries') && g[2]?.[1]?.includes('pm'),
    );
    const tDom = tables.find(
      (g) => g[0]?.[0]?.startsWith('Domain') && g.some((r) => r[0]?.startsWith('Crisis Resilience')),
    );
    const tCost = tables.find(
      (g) => g[0]?.[0] === 'Benchmark' && g.some((r) => r[0] === 'GeoExpertQueries' && r[1]?.includes('$')),
    );
    if (!tMain || !tDom || !tCost) throw new Error('GeoExpertQueries tables not found');

    const mainRow = tMain.find((r) => r[0] === 'GeoExpertQueries')!;
    const costRow = tCost.find((r) => r[0] === 'GeoExpertQueries')!;
    const domByCol = new Map<string, Record<string, number>>();
    const domKeys: [RegExp, string][] = [
      [/^Crisis Resilience/i, 'crisisResilience'],
      [/^Public Health/i, 'publicHealth'],
      [/^Site Selection/i, 'siteSelection'],
      [/^Operational/i, 'operational'],
    ];
    for (let c = 1; c < tDom[0].length; c++) {
      const key = `${tDom[0][c].trim()}|${tDom[1][c].trim()}`;
      const partVals: Record<string, number> = {};
      for (const [pat, k] of domKeys) {
        const row = tDom.find((r) => pat.test(r[0] ?? ''));
        if (row?.[c]) partVals[k] = parseMeanStd(row[c]).mean;
      }
      domByCol.set(key, partVals);
    }

    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < tMain[0].length; c++) {
      const setting = tMain[0][c].trim();
      const code = tMain[1][c].trim();
      const model = MODEL_MAP[code] ?? code;
      const { mean, std } = parseMeanStd(mainRow[c]);
      const cost = parseUsd(costRow[c]);
      const doms = domByCol.get(`${setting}|${code}`) ?? {};
      rows.push({
        model,
        setting,
        score: mean,
        trials: 3,
        cost,
        metrics: {
          ...(std > 0 ? { std } : {}),
          ...doms,
        },
      });
    }
    return checked(rows, 8);
  },
};
export default board;
