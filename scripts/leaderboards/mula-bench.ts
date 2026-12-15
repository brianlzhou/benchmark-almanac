import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'mula-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.23416',
  feed: 'https://arxiv.org/html/2609.23416',
  terms: 'Table 2 from the MuLA-Bench paper (arXiv:2609.23416, CC BY 4.0).',
  headline: 'Overall accuracy across 5,038 evidence-grounded audio-language questions on MuLA-Bench.',
  stats: {
    semantic: { name: 'Semantic Evidence', unit: '%' },
    acoustic: { name: 'Acoustic Evidence', unit: '%' },
    factual: { name: 'Factual', unit: '%' },
    reasoning: { name: 'Reasoning', unit: '%' },
    temporal: { name: 'Temporal', unit: '%' },
    longRange: { name: 'Long-Range', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.23416');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /fixed benchmark/i.test(t.caption));
    if (!tbl) throw new Error('MuLA-Bench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const ov = firstNum(r[1]);
      if (ov === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: ov,
        metrics: {
          ...(firstNum(r[2]) !== undefined ? { semantic: firstNum(r[2])! } : {}),
          ...(firstNum(r[3]) !== undefined ? { acoustic: firstNum(r[3])! } : {}),
          ...(firstNum(r[4]) !== undefined ? { factual: firstNum(r[4])! } : {}),
          ...(firstNum(r[5]) !== undefined ? { reasoning: firstNum(r[5])! } : {}),
          ...(firstNum(r[6]) !== undefined ? { temporal: firstNum(r[6])! } : {}),
          ...(firstNum(r[7]) !== undefined ? { longRange: firstNum(r[7])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
