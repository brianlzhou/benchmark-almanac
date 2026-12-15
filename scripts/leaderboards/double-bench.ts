import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://ojs.aaai.org/index.php/AAAI/article/download/40574/44535';

const board: Leaderboard = {
  benchmark: 'double-bench',
  static: 'paper',
  url: 'https://ojs.aaai.org/index.php/AAAI/article/view/40574',
  feed: FEED,
  terms: 'Table 2 from the DOUBLE-BENCH AAAI 2026 paper (AAAI Press, open access).',
  headline: 'Average top-5 document retrieval accuracy (hit@5, %) across single-hop, 2-hop, and 3-hop queries from Table 2, with per-hop hit@5 in parts and average hit@1/hit@3 in stats.',
  parts: {
    singleHopHit5: { name: 'Single-Hop hit@5', unit: '%' },
    twoHopHit5: { name: '2-Hop hit@5', unit: '%' },
    threeHopHit5: { name: '3-Hop hit@5', unit: '%' },
  },
  stats: {
    avgHit1: { name: 'Average hit@1', unit: '%' },
    avgHit3: { name: 'Average hit@3', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Average\s+Single Hop\s+2-Hop\s+3-Hop/, /Table 2:\s*Retrieval accuracy/, 4500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:0\.\d{3}\s+){11}0\.\d{3})\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const n = m[2].trim().split(/\s+/).map(Number);
      rows.push({
        model: guardSnapshot(raw),
        score: round(n[2] * 100, 1),
        metrics: {
          singleHopHit5: round(n[5] * 100, 1),
          twoHopHit5: round(n[8] * 100, 1),
          threeHopHit5: round(n[11] * 100, 1),
          avgHit1: round(n[0] * 100, 1),
          avgHit3: round(n[1] * 100, 1),
        },
      });
    }
    if (rows.length < 9) throw new Error('DOUBLE-BENCH Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
