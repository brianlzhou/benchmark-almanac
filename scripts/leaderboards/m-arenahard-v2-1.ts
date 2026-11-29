// m-ArenaHard-v2.1 (Cohere Labs) results from Tables 5 and 6 of arXiv:2603.11510 (Tiny Aya).
// Headline is mean judge score across 66 languages, with cross-language standard deviation in
// metrics.std and line-level language pass rate (%) from Table 6 in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2603.11510';
const HTML = 'https://arxiv.org/html/2603.11510';

function parseValStd(cell: string): { value: number; std: number } {
  const m = cell.replace(/\s+/g, ' ').match(/(-?\d+(?:\.\d+)?)\s*\(\s*(\d+(?:\.\d+)?)\s*\)/);
  if (!m) throw new Error(`Unexpected Tiny Aya cell: ${cell}`);
  return { value: Number(m[1]), std: Number(m[2]) };
}

const board: Leaderboard = {
  benchmark: 'm-arenahard-v2-1',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Tables 5 and 6)`,
  terms: PAPER_TERMS,
  stats: {
    langPassRate: { name: 'Language pass rate', unit: '%', better: 'higher' },
  },
  aliases: {
    'Qwen3-4B': 'qwen3-4b',
    'Qwen3.5-4B': 'qwen3-5-4b',
    'Ministral-3-3B': 'ministral-3-3b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const tMain = tables.find(
      (g) => g[0]?.[0] === 'Model' && g[0]?.[2]?.includes('mArenaHard') && g[0]?.[4]?.includes('Flores'),
    );
    const tLpr = tables.find(
      (g) => g[0]?.[0] === 'Model' && g[0]?.[2]?.includes('mArenaHard') && g[0]?.length === 4,
    );
    if (!tMain || !tLpr) throw new Error('m-ArenaHard-v2.1 tables not found');
    const lprMap = new Map(tLpr.slice(1).map((r) => [r[0].trim(), parseValStd(r[2]).value]));
    const rows: LeaderboardRow[] = [];
    for (const r of tMain.slice(1)) {
      if (r.length < 3 || !r[0]?.trim()) continue;
      const model = r[0].trim();
      const { value, std } = parseValStd(r[2]);
      const langPassRate = lprMap.get(model);
      rows.push({
        model,
        score: value,
        metrics: {
          std,
          ...(langPassRate != null ? { langPassRate } : {}),
        },
      });
    }
    return checked(rows, 5);
  },
};
export default board;
