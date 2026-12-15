import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'marca',
  static: 'paper',
  harnesses: 'system',
  reference: ['Basic'],
  url: 'https://arxiv.org/abs/2604.14448',
  feed: 'https://arxiv.org/html/2604.14448',
  terms: 'Table 1 from the MARCA paper (arXiv:2604.14448, CC BY 4.0).',
  headline: 'Mean bilingual English and Portuguese checklist accuracy (scaled to percentage) under Basic and Orchestrator agent frameworks.',
  stats: {
    en: { name: 'English Checklist Accuracy', unit: '%' },
    pt: { name: 'Portuguese Checklist Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.14448');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Checklist Accuracy/i.test(t.caption));
    if (!tbl) throw new Error('MARCA Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const enBasic = firstNum(r[1]);
      const enOrch = firstNum(r[2]);
      const ptBasic = firstNum(r[3]);
      const ptOrch = firstNum(r[4]);
      if (enBasic !== undefined && ptBasic !== undefined) {
        rows.push({
          model: guardSnapshot(name),
          harness: 'Basic',
          score: round(((enBasic + ptBasic) / 2) * 100, 2),
          metrics: { en: round(enBasic * 100, 2), pt: round(ptBasic * 100, 2) },
        });
      }
      if (enOrch !== undefined && ptOrch !== undefined) {
        rows.push({
          model: guardSnapshot(name),
          harness: 'Orchestrator',
          score: round(((enOrch + ptOrch) / 2) * 100, 2),
          metrics: { en: round(enOrch * 100, 2), pt: round(ptOrch * 100, 2) },
        });
      }
    }
    return rows;
  },
};

export default board;
