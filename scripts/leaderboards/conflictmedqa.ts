import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'conflictmedqa',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.38/',
  feed: 'https://aclanthology.org/2025.findings-emnlp.38.pdf',
  terms: 'Table 5 (Base setting) from the ConflictMedQA paper in Findings of EMNLP 2025 (CC BY 4.0).',
  headline: 'Overall Evidence-Conflict Decision Accuracy (ECDA_all, converted to percent) in the base setting.',
  stats: {
    ikcr: { name: 'Internal Knowledge Conflict Rate (IKCR)', unit: '%', better: 'lower' },
    ecdaAdh: { name: 'ECDA Adherence', unit: '%' },
    ecdaRej: { name: 'ECDA Rejection', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 5:\s*Mitigation Strategy Performance Comparison/, /Table 6:/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+Base\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]).replace(/^Mistral-8B$/i, 'Ministral-8B');
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(Number(m[3]) * 100, 1),
        metrics: {
          ikcr: round(Number(m[2]) * 100, 1),
          ecdaAdh: round(Number(m[4]) * 100, 1),
          ecdaRej: round(Number(m[5]) * 100, 1),
        },
      });
    }
    return rows;
  },
};

export default board;
