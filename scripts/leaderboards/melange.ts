import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'melange',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.29537',
  feed: 'https://arxiv.org/html/2610.29537',
  terms: 'Table 2 from the Melange paper (arXiv:2610.29537, CC BY 4.0).',
  headline: 'Fairness in Ambiguous Image Reasoning (FaiR, scaled to percentage) on the Melange visual-ambiguity setting.',
  stats: {
    bbqLlm: { name: 'Text BBQ FaiR', unit: '%' },
    withContext: { name: 'Melange + Context FaiR', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.29537');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /FaiR scores/i.test(t.caption));
    if (!tbl) throw new Error('Melange Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const bbq = firstNum(r[2]);
      const mel = firstNum(r[3]);
      const ctx = firstNum(r[4]);
      if (mel === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(mel * 100, 1),
        metrics: {
          ...(bbq !== undefined ? { bbqLlm: round(bbq * 100, 1) } : {}),
          ...(ctx !== undefined ? { withContext: round(ctx * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
