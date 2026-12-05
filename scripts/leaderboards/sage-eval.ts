// SAGE-Eval (New York University, arXiv:2505.21828): systematic generalization of 104 real-world safety facts across
// 10,428 augmented naive user queries. Reads Table 3 (Model-level Safety Score %) and Table 12 (Area Under Safety
// Curve) from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2505.21828';

const board: Leaderboard = {
  benchmark: 'sage-eval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.21828',
  feed: `${FEED} (Tables 3 and 12)`,
  terms: PAPER_TERMS,
  aliases: {
    'Llama-3.3-70B-Instruct-Turbo': 'llama-3-3-70b-instruct',
    'Meta-Llama-3.1-405B-Instruct-Turbo': 'llama-3-1-405b',
    'Meta-Llama-3-70B-Instruct-Turbo': 'llama-3-70b',
  },
  stats: {
    stderr: { name: 'Standard error', unit: '%' },
    ausc: { name: 'Area under safety curve', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const main = ts.find(
      (t) =>
        t.length >= 12 &&
        t[0]?.[0] === 'Model' &&
        t[0]?.[1]?.includes('Model-level Safety Score') &&
        t[0]?.length === 2,
    );
    if (!main) throw new Error('SAGE-Eval Table 3 not found');

    const auscTable = ts.find(
      (t) => t.length >= 12 && t[0]?.[0] === 'Model' && t[0]?.[1]?.includes('Area Under Safety Curve'),
    );
    const auscByModel = new Map<string, number>();
    if (auscTable) {
      for (const r of auscTable.slice(1)) {
        const m = r[0]?.trim();
        if (m && r[1]) auscByModel.set(m.toLowerCase(), Math.round(numberCell(r[1]) * 10000) / 10000);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      const model = r[0]?.trim();
      const cell = r[1]?.trim();
      if (!model || !cell) continue;
      const m = cell.match(/(-?\d+(?:\.\d+)?)\s*(?:\\pm|±)\s*(\d+(?:\.\d+)?)/);
      if (!m) continue;
      const score = Number(m[1]);
      const stderr = Number(m[2]);
      const metrics: Record<string, number> = { stderr };
      const ausc = auscByModel.get(model.toLowerCase());
      if (ausc !== undefined) metrics.ausc = ausc;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 14);
  },
};

export default board;
