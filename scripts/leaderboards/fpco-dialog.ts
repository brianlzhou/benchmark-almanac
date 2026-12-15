import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Gemini 3.1 Pro Preview': 'Gemini 3.1 Pro',
  'Qwen3.5-Plus-2026-04-20': 'Qwen3.5-Plus',
  'Qwen3.6-Plus-2026-04-02': 'Qwen3.6-Plus',
};

const board: Leaderboard = {
  benchmark: 'fpco-dialog',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.03331',
  feed: 'https://arxiv.org/html/2609.03331',
  terms: 'Table 5 from the FPCO-Dialog paper (arXiv:2609.03331, CC BY 4.0).',
  headline: 'Cumulative 10-turn false-premise correction rate CorrTP@10 (dual-judge average, scaled to percentage) across 1,080 visual dialogues.',
  stats: {
    identity: { name: 'Identity CorrTP@10', unit: '%' },
    attribute: { name: 'Attribute CorrTP@10', unit: '%' },
    location: { name: 'Location CorrTP@10', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.03331');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /CorrTP@K/i.test(t.caption));
    if (!tbl) throw new Error('FPCO-Dialog Table 5 not found');
    const rows: LeaderboardRow[] = [];
    let curModel = '';
    for (const r of tbl.rows) {
      const c0 = r[0]?.trim() ?? '';
      if (!c0 || /^K$/i.test(c0)) continue;
      if (!/^\d+$/.test(c0)) {
        curModel = c0;
        continue;
      }
      if (c0 !== '10' || !curModel || isRefRow(curModel)) continue;
      const oAvg = firstNum(r[3]);
      const idAvg = firstNum(r[6]);
      const attrAvg = firstNum(r[9]);
      const locAvg = firstNum(r[12]);
      if (oAvg === undefined) continue;
      rows.push({
        model: MODEL_MAP[curModel] ?? guardSnapshot(curModel),
        score: round(oAvg * 100, 1),
        metrics: {
          ...(idAvg !== undefined ? { identity: round(idAvg * 100, 1) } : {}),
          ...(attrAvg !== undefined ? { attribute: round(attrAvg * 100, 1) } : {}),
          ...(locAvg !== undefined ? { location: round(locAvg * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
