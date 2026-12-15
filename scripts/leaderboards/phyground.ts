import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'phyground',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.10806',
  feed: 'https://arxiv.org/html/2605.10806',
  terms: 'Table 2 from the PhyGround paper (arXiv:2605.10806, CC BY 4.0).',
  headline: 'Human evaluation overall score (1 to 5 scale, scaled to percentage of the 5-point maximum) over 250 physical video prompts.',
  parts: {
    solidBody: 'Solid-Body Physics',
    fluid: 'Fluid Physics',
    optical: 'Optical Physics',
  },
  stats: {
    rawOverall: { name: 'Overall Score (1-5)', unit: 'score', better: 'higher' },
    sa: { name: 'Semantic Alignment (1-5)', unit: 'score', better: 'higher' },
    ptv: { name: 'Physical Temporal Validity (1-5)', unit: 'score', better: 'higher' },
    persistence: { name: 'Object Persistence (1-5)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.10806');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Human evaluation results on PhyGround/i.test(t.caption));
    if (!tbl) throw new Error('PhyGround Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const sa = firstNum(r[1]);
      const ptv = firstNum(r[2]);
      const persistence = firstNum(r[3]);
      const solidBody = firstNum(r[4]);
      const fluid = firstNum(r[5]);
      const optical = firstNum(r[6]);
      const rawOverall = firstNum(r[7]);
      if (rawOverall === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(rawOverall * 20, 1),
        metrics: {
          rawOverall,
          ...(solidBody !== undefined ? { solidBody: round(solidBody * 20, 1) } : {}),
          ...(fluid !== undefined ? { fluid: round(fluid * 20, 1) } : {}),
          ...(optical !== undefined ? { optical: round(optical * 20, 1) } : {}),
          ...(sa !== undefined ? { sa } : {}),
          ...(ptv !== undefined ? { ptv } : {}),
          ...(persistence !== undefined ? { persistence } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
