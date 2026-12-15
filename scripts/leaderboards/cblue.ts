import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2022.acl-long.544.pdf';

const board: Leaderboard = {
  benchmark: 'cblue',
  static: 'paper',
  url: 'https://aclanthology.org/2022.acl-long.544/',
  feed: FEED,
  terms: 'Table 3 from the CBLUE ACL 2022 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Macro-averaged Chinese biomedical NLU score (%) across all eight CBLUE tasks from Table 3, excluding the Human reference row.',
  parts: {
    cmeee: { name: 'CMeEE', unit: '%' },
    cmeie: { name: 'CMeIE', unit: '%' },
    cdn: { name: 'CHIP-CDN', unit: '%' },
    ctc: { name: 'CHIP-CTC', unit: '%' },
    sts: { name: 'CHIP-STS', unit: '%' },
    qic: { name: 'KUAKE-QIC', unit: '%' },
    qtr: { name: 'KUAKE-QTR', unit: '%' },
    qqr: { name: 'KUAKE-QQR', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+CMeEE\s+CMeIE\s+CDN/, /Table 3:\s*Performance of baseline models/, 3000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:\d+\.\d+\s+){8}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const n = m[2].trim().split(/\s+/).map(Number);
      rows.push({
        model: guardSnapshot(raw),
        score: n[8],
        metrics: {
          cmeee: n[0],
          cmeie: n[1],
          cdn: n[2],
          ctc: n[3],
          sts: n[4],
          qic: n[5],
          qtr: n[6],
          qqr: n[7],
        },
      });
    }
    if (rows.length < 11) throw new Error('CBLUE Table 3 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
