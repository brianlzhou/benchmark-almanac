// Aegis 2.0 Test Set content safety results from Table 4 of arXiv:2501.09004 (NVIDIA).
// Headline is Response Classification F1 (0 to 1 scaled to 0 to 100%), with Prompt Classification F1
// kept in stats. Scores are averages over 3 random seeds.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2501.09004';
const HTML = 'https://arxiv.org/html/2501.09004';

const board: Leaderboard = {
  benchmark: 'aegis-2-0',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Table 4)`,
  terms: PAPER_TERMS,
  stats: {
    promptF1: { name: 'Prompt classification F1', unit: '%', better: 'higher' },
  },
  aliases: {},
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (g) =>
        g[0]?.[0]?.includes('Aegis2.0 Test Set') &&
        g[0]?.[1]?.includes('Prompt Classification') &&
        g[0]?.[2]?.includes('Response Classification'),
    );
    if (!t) throw new Error('Aegis 2.0 Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 3 || !/^\d+(?:\.\d+)?$/.test(r[1]?.trim() ?? '')) continue;
      const raw = r[0].trim();
      const isAblation = /^[-−]\s*Refusal Data/i.test(raw);
      rows.push({
        model: isAblation ? 'Llama3.1-AegisGuard' : raw,
        ...(isAblation ? { setting: 'Without refusal data' } : {}),
        score: Math.round(numberCell(r[2]) * 10000) / 100,
        trials: 3,
        metrics: {
          promptF1: Math.round(numberCell(r[1]) * 10000) / 100,
        },
      });
    }
    return checked(rows, 6);
  },
};
export default board;
