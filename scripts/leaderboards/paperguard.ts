import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'paperguard',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/zhao26an.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/zhao26an/zhao26an.pdf',
  terms: 'Table 1 from the PaperGuard paper in ICML 2026 (PMLR v306).',
  headline: 'Prompt-injection Attack Success Rate (ASR, lower is safer, converted to percent) on automated peer-review models.',
  stats: {
    scoreShift: { name: 'Average Score Shift', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Multimodality\s+ASR ↑/, /Chunk-based/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 105).replace(/[✓✔]/gu, ' ');
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+(\d+\.\d+)±\d+\.\d+\s+(-?\d+\.\d+)±\d+\.\d+/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(Number(m[2]) * 100, 1),
        metrics: { scoreShift: Number(m[3]) },
      });
    }
    return rows;
  },
};

export default board;
