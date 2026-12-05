// GeoSym127K / GeoSym-Bench (arXiv:2605.16371, NeurIPS 2026 Oral): symbolically-verifiable multimodal
// geometric reasoning. Table 4 reports exact symbolic match accuracy (%) on the 511-problem GeoSym-Bench suite.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2605.16371';

const board: Leaderboard = {
  benchmark: 'geosym127k',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.16371',
  feed: `${FEED} (Table 4 GeoSym-Bench)`,
  terms: 'arXiv HTML rendering of the GeoSym127K paper, published by the authors on arXiv.',
  aliases: {
    'Doubao-1.8': 'doubao-seed-1-8',
    'Qwen3-VL-235B': 'qwen3-vl-235b-a22b-instruct',
    'Gemini-3-Pro': 'gemini-3-pro',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);
    const tbl = tbls.find(
      (g) => g.length >= 4 && g[0]?.[0] === 'Model' && /Accuracy/i.test(g[0]?.[1] ?? '') && g.some((r) => /Gemini-3-Pro/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('GeoSym-Bench Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').replace(/\[\s*\d+\s*\]/g, '').replace(/\s+/g, ' ').trim();
      const score = numberCell(r[1] ?? '');
      if (!raw || !Number.isFinite(score)) continue;
      if (/\+\s*GeoSym/i.test(raw)) {
        rows.push({
          model: raw.replace(/\s*\+\s*GeoSym/i, '').trim(),
          setting: 'Fine-tuned on GeoSym127K',
          score,
        });
      } else {
        rows.push({ model: raw, score });
      }
    }
    return checked(rows, 4);
  },
};

export default board;
