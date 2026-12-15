// FenBench: visual chess board understanding benchmark (200 tasks across 4 categories), read from the paper PDF.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/puccibets/fenbench/master/paper/fenbench_paper.pdf';

const board: Leaderboard = {
  benchmark: 'fenbench',
  static: 'paper',
  url: 'https://github.com/puccibets/fenbench',
  feed: FEED,
  terms: 'Public technical report in the FenBench GitHub repository (github.com/puccibets/fenbench).',
  parts: {
    pieceId: { name: 'Piece Identification', group: 'Task category' },
    squareLoc: { name: 'Square Location', group: 'Task category' },
    pieceCount: { name: 'Piece Counting', group: 'Task category' },
    fenGen: { name: 'FEN Generation', group: 'Task category' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const marker of ['Table 2: Model Performance on FenBench', 'Table 3: Impact of Reasoning Effort']) {
      const start = text.indexOf(marker);
      if (start < 0) continue;
      const chunk = text.slice(start, start + 1400);
      for (const line of chunk.split('\n')) {
        const m = line.trim().match(/^([A-Za-z0-9][A-Za-z0-9 ._-]+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
        if (!m) continue;
        const rawModel = m[1].trim();
        if (/^Model$/i.test(rawModel) || seen.has(rawModel)) continue;
        seen.add(rawModel);
        const eff = rawModel.match(/\s+(Low|Medium|High)$/i);
        const model = eff ? rawModel.slice(0, eff.index).trim() : rawModel;
        const setting = eff ? eff[1].toLowerCase() : undefined;
        rows.push({
          model,
          ...(setting ? { setting } : {}),
          score: Number(m[6]),
          metrics: {
            pieceId: Number(m[2]),
            squareLoc: Number(m[3]),
            pieceCount: Number(m[4]),
            fenGen: Number(m[5]),
          },
        });
      }
    }
    return checked(rows, 7);
  },
};

export default board;
