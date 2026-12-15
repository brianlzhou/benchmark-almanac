import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'sage-deep-research',
  static: 'paper',
  url: 'https://arxiv.org/abs/2602.05975',
  feed: 'https://arxiv.org/html/2602.05975',
  terms: 'Table 2 from the SAGE paper (arXiv:2602.05975, CC BY 4.0).',
  headline: 'Average Web Search exact-match accuracy (%) across all four scientific domains on Short-Form verifiable questions (Table 2), with Open-Ended rubric score in stats.',
  stats: {
    openEnded: { name: 'Open-Ended Rubric Score (Web Search)', unit: '%' },
    cs: { name: 'Computer Science (Short-Form)', unit: '%' },
    healthcare: { name: 'Healthcare (Short-Form)', unit: '%' },
    humanities: { name: 'Humanities (Short-Form)', unit: '%' },
    natSci: { name: 'Natural Science (Short-Form)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2602.05975');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /two question types/i.test(t.caption));
    if (!tbl) throw new Error('SAGE Table 2 not found');
    const shortRows: Array<{ name: string; score: number; metrics: Record<string, number> }> = [];
    const openMap = new Map<string, number>();
    let searchMode = '';
    let qType = '';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (/^web search$/i.test(name)) { searchMode = 'Web Search'; continue; }
      if (/^corpus search$/i.test(name)) { searchMode = 'Corpus Search'; continue; }
      if (/short-form questions/i.test(name)) { qType = 'Short-Form'; continue; }
      if (/open-ended questions/i.test(name)) { qType = 'Open-Ended'; continue; }
      if (searchMode !== 'Web Search') continue;
      if (!name || /^method$/i.test(name) || isRefRow(name)) continue;
      const ov = firstNum(r[7]);
      if (ov === undefined) continue;
      if (qType === 'Short-Form') {
        shortRows.push({
          name,
          score: ov,
          metrics: {
            ...(firstNum(r[1]) !== undefined ? { cs: firstNum(r[1])! } : {}),
            ...(firstNum(r[2]) !== undefined ? { healthcare: firstNum(r[2])! } : {}),
            ...(firstNum(r[3]) !== undefined ? { humanities: firstNum(r[3])! } : {}),
            ...(firstNum(r[4]) !== undefined ? { natSci: firstNum(r[4])! } : {}),
          },
        });
      } else if (qType === 'Open-Ended') {
        openMap.set(name.toLowerCase(), ov);
      }
    }
    return shortRows.map((row) => {
      const oe = openMap.get(row.name.toLowerCase());
      return {
        model: guardSnapshot(row.name),
        score: row.score,
        metrics: {
          ...row.metrics,
          ...(oe !== undefined ? { openEnded: oe } : {}),
        },
      };
    });
  },
};

export default board;
