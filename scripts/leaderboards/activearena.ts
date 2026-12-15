import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'π 0.5': 'pi0.5',
};

const board: Leaderboard = {
  benchmark: 'activearena',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.24124',
  feed: 'https://arxiv.org/html/2609.24124',
  terms: 'Table 2 from the ActiveArena paper (arXiv:2609.24124, CC BY 4.0).',
  headline: 'Average in-distribution task success rate across 35 active-perception robotic manipulation tasks.',
  stats: {
    oodAvg: { name: 'Out-of-Distribution Avg Success', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.24124');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Simulation benchmark leaderboard/i.test(t.caption));
    if (!tbl) throw new Error('ActiveArena Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Method$/i.test(name) || isRefRow(name)) continue;
      const idAvg = firstNum(r[12]);
      const oodAvg = firstNum(r[13]);
      if (idAvg === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: idAvg,
        ...(oodAvg !== undefined ? { metrics: { oodAvg } } : {}),
      });
    }
    return rows;
  },
};

export default board;
