import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'sleuthbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.34228',
  feed: 'https://arxiv.org/html/2609.34228',
  terms: 'Tables 3 and 6 from the SleuthBench paper (arXiv:2609.34228, CC BY 4.0).',
  headline: 'Python-only overall accuracy across 140 tabular hidden-signal questions, with Python plus statistical engine accuracy in stats.',
  parts: {
    dataQuality: 'Data quality',
    featureContribution: 'Feature contribution',
  },
  stats: {
    pPlusETotal: { name: 'Python + Engine Overall', unit: '%', better: 'higher' },
    pPlusEDataQuality: { name: 'Python + Engine Data Quality', unit: '%', better: 'higher' },
    pPlusEFeatureContribution: { name: 'Python + Engine Feature Contribution', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.34228');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /Accuracy/i.test(t.caption));
    if (!tbl) throw new Error('SleuthBench Table 6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || /^All\s+models$/i.test(name) || isRefRow(name)) continue;
      const dq = firstNum(r[1]);
      const pPlusEDq = firstNum(r[2]);
      const fc = firstNum(r[4]);
      const pPlusEFc = firstNum(r[5]);
      const total = firstNum(r[7]);
      const pPlusETotal = firstNum(r[8]);
      if (total === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: total,
        metrics: {
          ...(dq !== undefined ? { dataQuality: dq } : {}),
          ...(fc !== undefined ? { featureContribution: fc } : {}),
          ...(pPlusETotal !== undefined ? { pPlusETotal } : {}),
          ...(pPlusEDq !== undefined ? { pPlusEDataQuality: pPlusEDq } : {}),
          ...(pPlusEFc !== undefined ? { pPlusEFeatureContribution: pPlusEFc } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
