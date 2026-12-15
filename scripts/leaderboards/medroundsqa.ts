import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'medroundsqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.103/',
  feed: 'https://aclanthology.org/2026.emnlp-main.103.pdf',
  terms: 'Table 2 from the MedRoundsQA paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Multi-turn clinical diagnostic accuracy (Dx(MT)) on MedRoundsQA.',
  stats: {
    dxSt: { name: 'Single-Turn Diagnostic Accuracy', unit: '%' },
    drop: { name: 'Multi-Turn Accuracy Drop', unit: '%', better: 'lower' },
    slotCov: { name: 'Slot Coverage', unit: '%' },
    relAcc: { name: 'Relative Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Turns\s+Dx\(ST\) \(%\)\s+Dx\(MT\) \(%\)/, /Table 2:\s*Main results/, 7000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const cleaned = rawLine.replace(/±\d+\.\d+/g, '');
      const m = cleaned.match(
        /^\s*(.+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const name = cleanCell(m[1].replace(/\([^)]*\)/g, ''));
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        score: Number(m[4]),
        metrics: {
          dxSt: Number(m[3]),
          drop: Number(m[5]),
          slotCov: Number(m[6]),
          relAcc: Number(m[7]),
        },
      });
    }
    return rows;
  },
};

export default board;
