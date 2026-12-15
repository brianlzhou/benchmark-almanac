import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'provena-med',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2393/',
  feed: 'https://aclanthology.org/2026.emnlp-main.2393.pdf',
  terms: 'Table 3 from the Provena-Med paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Attribution Yield (validity times precision, converted to percent), the ranking metric in Table 3.',
  stats: {
    hitAt1: { name: 'Diagnosis Hit@1', unit: '%' },
    validCite: { name: 'Citation Validity', unit: '%' },
    citePrec: { name: 'Citation Precision', unit: '%' },
    citeRecall: { name: 'Citation Recall', unit: '%' },
    unsafeRate: { name: 'Unsafe Prescribing Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /System\s+Diagnosis ↑\s+Attribution to world/, /Models:\s*Gemma 3/, 5000);
    const lines = sec.split(/\r?\n/);
    const rows: LeaderboardRow[] = [];
    let pendingLabel = '';
    for (const line of lines) {
      const solo = line.match(/^\s*(MedGemma-27B)\s*†?\s*$/);
      if (solo) {
        pendingLabel = solo[1];
        continue;
      }
      const m = line.match(
        /^\s*(.*?)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(?:0\.\d+|n\/a)\s+(?:0\.\d+|n\/a)\s+(?:0\.\d+|n\/a)\s+(?:0\.\d+|n\/a)\s+(0\.\d+)\s*$/,
      );
      if (!m) continue;
      let name = cleanCell(m[1].replace(/[†‡]+/g, ''));
      if (!name && pendingLabel) {
        name = pendingLabel;
        pendingLabel = '';
      }
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(Number(m[6]) * 100, 1),
        metrics: {
          hitAt1: round(Number(m[2]) * 100, 1),
          validCite: round(Number(m[3]) * 100, 1),
          citePrec: round(Number(m[4]) * 100, 1),
          citeRecall: round(Number(m[5]) * 100, 1),
          unsafeRate: round(Number(m[7]) * 100, 1),
        },
      });
    }
    return rows;
  },
};

export default board;
