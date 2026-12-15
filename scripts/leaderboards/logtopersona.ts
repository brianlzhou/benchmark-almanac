import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'logtopersona',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.33510',
  feed: 'https://arxiv.org/html/2611.33510',
  terms: 'Table 2 from the LogToPersona paper (arXiv:2611.33510, CC BY 4.0).',
  headline: 'Zero-shot Average Persona Prediction Score (PPS) without log filtering across on-device language models.',
  stats: {
    semanticSim: { name: 'Semantic Similarity Filtered PPS', unit: '%' },
    exactMatchFilter: { name: 'Exact Match Filtered PPS', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.33510');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /persona prediction score/i.test(t.caption));
    if (!tbl) throw new Error('LogToPersona Table 2 not found');
    const models = [
      'Qwen3-4B', 'Qwen3-8B', 'Qwen3-14B',
      'Gemma-3-4B', 'Gemma-3-12B',
      'Gemma-4-E2B', 'Gemma-4-E4B',
      'Ministral-3-8B', 'Ministral-3-14B',
    ];
    const noFilt = tbl.rows.find((r) => /^no filtering$/i.test(r[0]?.trim() ?? ''));
    const exactRow = tbl.rows.find((r) => /^exact match$/i.test(r[0]?.trim() ?? ''));
    const semRow = tbl.rows.find((r) => /^semantic similarity$/i.test(r[0]?.trim() ?? ''));
    if (!noFilt) throw new Error('LogToPersona No Filtering row not found');
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const sc = firstNum(noFilt[i + 2]);
      if (sc === undefined) continue;
      rows.push({
        model: guardSnapshot(models[i]),
        score: sc,
        metrics: {
          ...(firstNum(semRow?.[i + 2]) !== undefined ? { semanticSim: firstNum(semRow?.[i + 2])! } : {}),
          ...(firstNum(exactRow?.[i + 2]) !== undefined ? { exactMatchFilter: firstNum(exactRow?.[i + 2])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
