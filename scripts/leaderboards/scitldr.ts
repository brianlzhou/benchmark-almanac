// SciTLDR (arXiv:2004.15011, Table 3): extreme summarization of computer science papers reporting
// test set max ROUGE-1 (%) under Abstract-only and Abstract+Introduction+Conclusion (AIC) inputs,
// with ROUGE-2 and ROUGE-L in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2004.15011';

function cleanMethod(raw: string): string {
  return raw
    .replace(/\s+[A-Z][a-zA-Z-]+\s+and\s+[A-Z][a-zA-Z-]+\s*\(\d{4}\).*$/, '')
    .replace(/\s+[A-Z][a-zA-Z-]+\s+et\s+al\.\s*\(\d{4}\).*$/, '')
    .replace(/\s*\(Ours\)\s*$/i, '')
    .trim();
}

const board: Leaderboard = {
  benchmark: 'scitldr',
  static: 'paper',
  url: 'https://arxiv.org/abs/2004.15011',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Test set maximum ROUGE-1 (%) across Abstract-only and AIC input settings from Table 3, with ROUGE-2 and ROUGE-L in stats.',
  stats: {
    rouge2: { name: 'Max ROUGE-2', unit: '%', better: 'higher' },
    rougeL: { name: 'Max ROUGE-L', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 9 &&
          t[0]?.length === 7 &&
          /Abstract-only/i.test(t[0]?.join(' ') ?? '') &&
          /AIC/i.test(t[0]?.join(' ') ?? '') &&
          t.some((r) => /PACSUM/i.test(r[0] ?? '')),
      );
    if (!tbl) throw new Error('SciTLDR Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Oracle$/i.test(raw)) continue;
      const model = cleanMethod(raw);
      const aR1 = num(r[1]);
      const aR2 = num(r[2]);
      const aRL = num(r[3]);
      if (aR1 !== undefined) {
        const metrics: Record<string, number> = {};
        if (aR2 !== undefined) metrics.rouge2 = aR2;
        if (aRL !== undefined) metrics.rougeL = aRL;
        rows.push({ model, setting: 'Abstract-only', score: aR1, metrics });
      }
      const cR1 = num(r[4]);
      const cR2 = num(r[5]);
      const cRL = num(r[6]);
      if (cR1 !== undefined) {
        const metrics: Record<string, number> = {};
        if (cR2 !== undefined) metrics.rouge2 = cR2;
        if (cRL !== undefined) metrics.rougeL = cRL;
        rows.push({ model, setting: 'AIC', score: cR1, metrics });
      }
    }
    return checked(rows, 14);
  },
};

export default board;
