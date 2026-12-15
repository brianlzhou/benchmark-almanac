import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'discernbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.28787',
  feed: 'https://arxiv.org/html/2611.28787',
  terms: 'Table 1 from the DiscernBench paper (arXiv:2611.28787, CC BY 4.0).',
  headline: 'Cooperative Discernment Score (scaled to percentage) across Single-Agent, Single Specialist, and Role-Specialized Multi-Agent architectures.',
  stats: {
    oer: { name: 'Over-Escalation Rate (OER)', unit: '%', better: 'lower' },
    cpi: { name: 'Compliance Precision Index (CPI)', unit: '%' },
    pcs: { name: 'Policy Consistency Score (PCS)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.28787');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Main cooperative discernment results/i.test(t.caption));
    if (!tbl) throw new Error('DiscernBench Table 1 not found');
    const rows: LeaderboardRow[] = [];
    const configs: Array<{ name: string; offset: number }> = [
      { name: 'Single-Agent (B1)', offset: 1 },
      { name: 'Single Specialist (B2)', offset: 6 },
      { name: 'Multi-Agent (B3)', offset: 11 },
    ];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      for (const cfg of configs) {
        const cds = firstNum(r[cfg.offset]);
        if (cds === undefined) continue;
        const oer = firstNum(r[cfg.offset + 1]);
        const cpi = firstNum(r[cfg.offset + 2]);
        const pcs = firstNum(r[cfg.offset + 4]);
        const scale = cds <= 1.05 ? 100 : 1;
        rows.push({
          model: guardSnapshot(name),
          setting: cfg.name,
          score: round(cds * scale, 2),
          metrics: {
            ...(oer !== undefined ? { oer: round(oer * (oer <= 1.05 ? 100 : 1), 2) } : {}),
            ...(cpi !== undefined ? { cpi: round(cpi * (cpi <= 1.05 ? 100 : 1), 2) } : {}),
            ...(pcs !== undefined ? { pcs: round(pcs * (pcs <= 1.05 ? 100 : 1), 2) } : {}),
          },
        });
      }
    }
    return rows;
  },
};

export default board;
