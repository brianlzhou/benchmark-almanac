import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

// Full checkpoint name verified from Section 3 / Appendix I.1 of arXiv:2610.38276
const MODEL_MAP: Record<string, string> = {
  'Qwen3-Omni': 'Qwen3-Omni-30B-A3B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'mixcardbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.38276',
  feed: 'https://arxiv.org/html/2610.38276',
  terms: 'Table 18 from the MixCardBench paper (arXiv:2610.38276, CC BY 4.0).',
  headline: 'Stage 2 overall card field score with predicted source tags (scaled to percentage) on MixCardBench-val (565 cards).',
  stats: {
    oracleAll: { name: 'Stage 2 Oracle-Tags All', unit: '%' },
    stage1Event: { name: 'Stage 1 Event F1', unit: '%' },
    stage1Segment: { name: 'Stage 1 Segment F1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.38276');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+18\b/i.test(t.caption) && /MixCardBench-val/i.test(t.caption));
    if (!tbl) throw new Error('MixCardBench Table 18 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const ev = firstNum(r[1]);
      const seg = firstNum(r[2]);
      const oraAll = firstNum(r[3]);
      const predAll = firstNum(r[7]);
      if (predAll === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round(predAll * 100, 1),
        metrics: {
          ...(oraAll !== undefined ? { oracleAll: round(oraAll * 100, 1) } : {}),
          ...(ev !== undefined ? { stage1Event: round(ev * 100, 1) } : {}),
          ...(seg !== undefined ? { stage1Segment: round(seg * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
