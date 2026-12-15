import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'voir-dire',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2467/',
  feed: 'https://aclanthology.org/2026.emnlp-main.2467.pdf',
  terms: 'Table 1 from the Voir Dire paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean Pearson correlation across U.S. and Chinese human judgment pools on Q1.',
  stats: {
    usPearson: { name: 'U.S. Pool Pearson r', unit: 'score' },
    cnPearson: { name: 'Chinese Pool Pearson r', unit: 'score' },
    usMae: { name: 'U.S. Pool MAE', unit: 'score', better: 'lower' },
    cnMae: { name: 'Chinese Pool MAE', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+us-r\s+cn-r\s+us-MAE\s+cn-MAE/, /Table 1:\s*Per-model Q1 alignment/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const right = rawLine.slice(52).trim();
      const m = right.match(/^([A-Za-z0-9._-]+)\s+(?:US|CN)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(-?\d+\.\d+)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      const usR = Number(m[2]);
      const cnR = Number(m[3]);
      rows.push({
        model: guardSnapshot(name),
        score: round((usR + cnR) / 2, 3),
        metrics: {
          usPearson: usR,
          cnPearson: cnR,
          usMae: Number(m[4]),
          cnMae: Number(m[5]),
        },
      });
    }
    return rows;
  },
};

export default board;
