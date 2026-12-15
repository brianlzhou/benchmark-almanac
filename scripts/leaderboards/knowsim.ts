import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'knowsim',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1307/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1307.pdf',
  terms: 'Table 16 from the KnowSim paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Average Information Quality (IQ) score across knowledge levels and tasks.',
  stats: {
    kg: { name: 'Knowledge Gain (KG)', unit: 'score' },
    dc: { name: 'Deepening Coverage (DC)', unit: 'score' },
    co: { name: 'Cognitive Overload (CO)', unit: 'score', better: 'lower' },
    meanRank: { name: 'Mean Rank', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 16:\s*Benchmarking 9 LLMs with/, /PREREQ\s*-\s*BLOCKED/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+(?:\.\d+)?)\s*\(\d+\)\s+(\d+(?:\.\d+)?)\s*\(\d+\)\s+(\d+(?:\.\d+)?)\s*\(\d+\)\s+(\d+(?:\.\d+)?)\s*\(\d+\)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const name = cleanCell(m[1]).replace(/^Qwen-3\.6-35B$/i, 'Qwen-3.6-35B-A3B');
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        score: Number(m[5]),
        metrics: {
          kg: Number(m[2]),
          dc: Number(m[3]),
          co: Number(m[4]),
          meanRank: Number(m[6]),
        },
      });
    }
    return rows;
  },
};

export default board;
