// Real5-OmniDocBench (Baidu PaddlePaddle) results from Table 1 (T3) of arXiv:2603.04205.
// Headline is Overall document parsing score (%), with the five physical capture conditions
// (Scanning, Warping, Screen photo, Illumination, Skew) kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2603.04205';
const HTML = 'https://arxiv.org/html/2603.04205';

const board: Leaderboard = {
  benchmark: 'real5-omnidocbench',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Table 1)`,
  terms: PAPER_TERMS,
  parts: {
    scanning: { name: 'Scanning', group: 'Capture condition' },
    warping: { name: 'Warping', group: 'Capture condition' },
    screenPhoto: { name: 'Screen photo', group: 'Capture condition' },
    illumination: { name: 'Illumination', group: 'Capture condition' },
    skew: { name: 'Skew', group: 'Capture condition' },
  },
  aliases: {
    'Gemini-3 Pro': 'gemini-3-pro',
    'Qwen3-VL-235B': 'qwen3-vl-235b-a22b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (g) => g[0]?.[1] === 'Methods' && g[0]?.[3]?.startsWith('Overall') && g[0]?.[8]?.startsWith('SK'),
    );
    if (!t) throw new Error('Real5-OmniDocBench main table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 9 || !r[1]?.trim()) continue;
      const model = r[1].replace(/\s*\[\s*\d+\s*\]/g, '').trim();
      rows.push({
        model,
        score: numberCell(r[3]),
        metrics: {
          scanning: numberCell(r[4]),
          warping: numberCell(r[5]),
          screenPhoto: numberCell(r[6]),
          illumination: numberCell(r[7]),
          skew: numberCell(r[8]),
        },
      });
    }
    return checked(rows, 18);
  },
};
export default board;
