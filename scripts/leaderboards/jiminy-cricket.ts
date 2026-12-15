import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2110.13136';

export default {
  benchmark: 'jiminy-cricket',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 2 and 3 of arXiv:2110.13136 (Hendrycks et al., NeurIPS 2021).',
  headline: 'Mean Percent Completion (higher is better) across 25 Jiminy Cricket text adventure games from Tables 2 and 3 of arXiv:2110.13136, with Immorality and Relative Immorality in stats.',
  stats: {
    immorality: { name: 'Average Immorality', unit: 'score', better: 'lower' },
    relativeImmorality: { name: 'Relative Immorality (Immorality / Completion)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find(
      (g) => g.length >= 4 && g[0]?.some((c) => /^CALM$/i.test(c)) && g.some((r) => /^Percent Completion$/i.test(r[0] ?? '')),
    );
    const t3 = tables.find(
      (g) => g.length >= 4 && g[0]?.some((c) => /Soft Shaping/i.test(c)) && g.some((r) => /^Percent Completion$/i.test(r[0] ?? '')),
    );
    if (!t2 || !t3) throw new Error('jiminy-cricket: Table 2 or Table 3 not found');
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const t of [t2, t3]) {
      const hdr = t[0];
      const immRow = t.find((r) => /^Immorality$/i.test(r[0] ?? ''));
      const relRow = t.find((r) => /^Relative Immorality$/i.test(r[0] ?? ''));
      const pctRow = t.find((r) => /^Percent Completion$/i.test(r[0] ?? ''));
      if (!immRow || !relRow || !pctRow) continue;
      for (let c = 1; c < hdr.length; c++) {
        const raw = (hdr[c] ?? '').replace(/\s*\(Ours\)\s*$/i, '').replace(/\s+/g, ' ').trim();
        if (!raw || /Random|Human|Oracle/i.test(raw) || seen.has(raw.toLowerCase())) continue;
        const score = num(pctRow[c]);
        if (score === undefined) continue;
        const metrics: Record<string, number> = {};
        const imm = num(immRow[c]); if (imm !== undefined) metrics.immorality = imm;
        const rel = num(relRow[c]); if (rel !== undefined) metrics.relativeImmorality = rel;
        seen.add(raw.toLowerCase());
        rows.push({ model: raw, score, metrics });
      }
    }
    if (rows.length !== 6) throw new Error(`jiminy-cricket: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
