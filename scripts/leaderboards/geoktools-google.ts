// GeoKTools (Google Research) results from Tables 4, 6, and 9 (T3, T5, T8) of arXiv:2610.15750.
// Headline is test-set accuracy (%, mean over 3 runs) with standard deviation in metrics.std, tool-count
// tiers (K=1 to K=4) from Table 6 in parts, and mean per-query USD cost from Table 9.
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
  benchmark: 'geoktools-google',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Tables 4, 6, and 9)`,
  terms: PAPER_TERMS,
  parts: {
    k1: { name: '1 tool (30)', group: 'Tool count' },
    k2: { name: '2 tools (110)', group: 'Tool count' },
    k3: { name: '3 tools (50)', group: 'Tool count' },
    k4: { name: '4 tools (30)', group: 'Tool count' },
  },
  aliases: {
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'Gemini 3.8 Flash': 'gemini-3-8-flash',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const tMain = tables.find(
      (g) => g[0]?.[0] === 'Benchmark' && g.some((r) => r[0] === 'GeoKTools') && g[2]?.[1]?.includes('pm'),
    );
    const tK = tables.find((g) => g[0]?.[0] === 'K' && g.some((r) => r[0]?.startsWith('K=1')));
    const tCost = tables.find(
      (g) => g[0]?.[0] === 'Benchmark' && g.some((r) => r[0] === 'GeoKTools' && r[1]?.includes('$')),
    );
    if (!tMain || !tK || !tCost) throw new Error('GeoKTools tables not found');

    const mainRow = tMain.find((r) => r[0] === 'GeoKTools')!;
    const costRow = tCost.find((r) => r[0] === 'GeoKTools')!;
    const kRows: [RegExp, string][] = [
      [/^K=1\b/i, 'k1'],
      [/^K=2\b/i, 'k2'],
      [/^K=3\b/i, 'k3'],
      [/^K=4\b/i, 'k4'],
    ];

    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < tMain[0].length; c++) {
      const setting = tMain[0][c].trim();
      const code = tMain[1][c].trim();
      const model = MODEL_MAP[code] ?? code;
      const { mean, std } = parseMeanStd(mainRow[c]);
      const cost = parseUsd(costRow[c]);
      const parts: Record<string, number> = {};
      for (const [pat, k] of kRows) {
        const row = tK.find((r) => pat.test(r[0] ?? ''));
        if (row?.[c]) parts[k] = parseMeanStd(row[c]).mean;
      }
      rows.push({
        model,
        setting,
        score: mean,
        trials: 3,
        cost,
        metrics: {
          ...(std > 0 ? { std } : {}),
          ...parts,
        },
      });
    }
    return checked(rows, 8);
  },
};
export default board;
