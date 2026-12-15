import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'polychartqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1764/',
  feed: 'https://aclanthology.org/2026.findings-acl.1764.pdf',
  terms: 'Table 4 from the PolyChartQA paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Zero-shot L-Accuracy on PolyChartQA multi-chart questions (converted to percent).',
  stats: {
    cotAcc: { name: 'CoT L-Accuracy', unit: '%' },
    vdspAcc: { name: 'VDSP L-Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Zero-shot\s+CoT\s+VDSP/, /Table 4:\s*L-Accuracy/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(Number(m[2]) * 100, 2),
        metrics: {
          cotAcc: round(Number(m[3]) * 100, 2),
          vdspAcc: round(Number(m[4]) * 100, 2),
        },
      });
    }
    return rows;
  },
};

export default board;
