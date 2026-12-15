import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'p3ibench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.21568',
  feed: 'https://arxiv.org/html/2610.21568',
  terms: 'Table 2 from the P3IBench paper (arXiv:2610.21568, CC BY 4.0).',
  headline: 'Overall average unidirectional proactive response score (PRS-U) across perception, risk prediction, and intervention.',
  stats: {
    prsB: { name: 'Overall Bidirectional PRS-B', unit: '%' },
    eventPrsU: { name: 'Event Perception PRS-U', unit: '%' },
    accidentPrsU: { name: 'Accident Prediction PRS-U', unit: '%' },
    crimePrsU: { name: 'Crime Prediction PRS-U', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.21568');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /PRS-U/i.test(t.caption));
    if (!tbl) throw new Error('P3IBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || /^Offline\s+Models|^Native\s+Proactive/i.test(name) || isRefRow(name)) continue;
      const evU = firstNum(r[1]);
      const accU = firstNum(r[5]);
      const crimeU = firstNum(r[7]);
      const prsU = firstNum(r[11]);
      const prsB = firstNum(r[12]);
      if (prsU === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: prsU,
        metrics: {
          ...(prsB !== undefined ? { prsB } : {}),
          ...(evU !== undefined ? { eventPrsU: evU } : {}),
          ...(accU !== undefined ? { accidentPrsU: accU } : {}),
          ...(crimeU !== undefined ? { crimePrsU: crimeU } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
