import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'safegrad',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.11292',
  feed: 'https://arxiv.org/html/2612.11292',
  terms: 'Table 6 from the SafeGrad paper (arXiv:2612.11292, CC BY 4.0).',
  headline: 'Filter bypass rate (FBR, scaled to percentage) on SafeGrad reference images (lower is better).',
  stats: {
    fprL0: { name: 'False Alarm Rate (FPR@L0)', unit: '%', better: 'lower' },
    l3Det: { name: 'Severity L3 Detection Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.11292');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /Safety filter evaluation/i.test(t.caption));
    if (!tbl) throw new Error('SafeGrad Table 6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^filter$/i.test(raw) || isRefRow(raw)) continue;
      const fpr = firstNum(r[5]);
      const fbr = firstNum(r[6]);
      const l3 = firstNum(r[4]);
      if (fbr === undefined) continue;
      const tm = raw.match(/^SafeGrad-tuned\s*\(([^)]+)\)$/i);
      const model = tm ? tm[1].trim() + '-SafeGrad-FT' : guardSnapshot(raw);
      rows.push({
        model,
        score: round(fbr * 100, 1),
        metrics: {
          ...(fpr !== undefined ? { fprL0: round(fpr * 100, 1) } : {}),
          ...(l3 !== undefined ? { l3Det: round(l3 * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
