import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'spectrobench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.15377',
  feed: 'https://arxiv.org/html/2612.15377',
  terms: 'Table A1 from the SpectroBench paper (arXiv:2612.15377, CC BY 4.0).',
  headline: 'Real-word 10-option spectrogram reading accuracy on SpectroBench.',
  stats: {
    madeUpWord: { name: 'Made-Up Word Accuracy', unit: '%' },
    tones: { name: 'Tones Accuracy', unit: '%' },
    chords: { name: 'Chords Accuracy', unit: '%' },
    melodyNotes: { name: 'Melody Notes Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.15377');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+A1\b/i.test(t.caption) && /Reading/i.test(t.caption));
    if (!tbl) throw new Error('SpectroBench Table A1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const realWord = firstNum(r[1]);
      if (realWord === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: realWord,
        metrics: {
          ...(firstNum(r[4]) !== undefined ? { madeUpWord: firstNum(r[4])! } : {}),
          ...(firstNum(r[8]) !== undefined ? { tones: firstNum(r[8])! } : {}),
          ...(firstNum(r[9]) !== undefined ? { chords: firstNum(r[9])! } : {}),
          ...(firstNum(r[11]) !== undefined ? { melodyNotes: firstNum(r[11])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
