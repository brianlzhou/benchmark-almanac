// Enigmata (ByteDance Seed and Tsinghua University, arXiv:2505.19914): 36 verifiable logical-puzzle tasks across
// seven categories. Reads Table 4 (Enigmata-Eval accuracy %) from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2505.19914';

const board: Leaderboard = {
  benchmark: 'enigmata',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.19914',
  feed: `${FEED} (Table 4)`,
  terms: PAPER_TERMS,
  aliases: {
    'DS-R1-Distilled-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
    'GPT-4o-1120': 'gpt-4o-nov-2024',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
  },
  parts: {
    crypto: 'Crypto',
    arithmetic: 'Arithmetic',
    logic: 'Logic',
    grid: 'Grid',
    graph: 'Graph',
    search: 'Search',
    sequential: 'Sequential',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const main = ts.find(
      (t) =>
        t.length >= 12 &&
        t[0]?.[0] === 'Model' &&
        t[0]?.[1] === 'Crypto' &&
        t[0]?.[8] === 'Overall',
    );
    if (!main) throw new Error('Enigmata Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      const raw = r[0]?.replace(/\s+/g, ' ').trim();
      if (!raw || !r[8]) continue;
      // Separate explicit reasoning effort/thinking suffixes into setting when helpful
      let model = raw.replace(/\s*-\s+/g, '-');
      let setting: string | undefined;
      if (model.endsWith('-high')) {
        model = model.slice(0, -5);
        setting = 'high';
      } else if (model.endsWith('-Thinking')) {
        model = model.slice(0, -9);
        setting = 'thinking';
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: numberCell(r[8]),
        metrics: {
          crypto: numberCell(r[1]),
          arithmetic: numberCell(r[2]),
          logic: numberCell(r[3]),
          grid: numberCell(r[4]),
          graph: numberCell(r[5]),
          search: numberCell(r[6]),
          sequential: numberCell(r[7]),
        },
      });
    }
    return checked(rows, 12);
  },
};

export default board;
