import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

function pctInParens(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const m = raw.match(/\((\d+(?:\.\d+)?)%\)/);
  return m ? Number(m[1]) : undefined;
}

const board: Leaderboard = {
  benchmark: 'nsv-shift',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.33899',
  feed: 'https://arxiv.org/html/2609.33899',
  terms: 'Table 1 from the NSV-Shift paper (arXiv:2609.33899, CC BY 4.0).',
  headline: 'Mean accuracy across Q1 perception, Q2 valence, Q3 fine-grained emotion, and Q4 counterfactual response matching on NSV-Shift.',
  stats: {
    q1: { name: 'Q1 Perception Accuracy', unit: '%' },
    q2: { name: 'Q2 Valence Accuracy', unit: '%' },
    q3: { name: 'Q3 Fine-Grained Emotion', unit: '%' },
    q4: { name: 'Q4 Counterfactual Response', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.33899');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /NSV-Shift/i.test(t.caption));
    if (!tbl) throw new Error('NSV-Shift Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const q1 = pctInParens(r[1]);
      const q2 = pctInParens(r[2]);
      const q3 = pctInParens(r[3]);
      const q4 = pctInParens(r[4]);
      if (q1 === undefined || q2 === undefined || q3 === undefined || q4 === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((q1 + q2 + q3 + q4) / 4, 1),
        metrics: { q1, q2, q3, q4 },
      });
    }
    return rows;
  },
};

export default board;
