import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'schemabridge',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.17044',
  feed: 'https://arxiv.org/html/2611.17044',
  terms: 'Table V from the SchemaBridge paper (arXiv:2611.17044, CC BY 4.0).',
  headline: 'Mean Direct Text2Schema Tables F1 (scaled to percentage) averaged across RSchema and SchemaBench from Table V, with per-dataset F1 in parts.',
  parts: {
    rschemaTablesF1: { name: 'RSchema Tables F1', unit: '%' },
    schemabenchTablesF1: { name: 'SchemaBench Tables F1', unit: '%' },
  },
  stats: {
    rschemaNged: { name: 'RSchema Structural nGED', unit: 'score', better: 'lower' },
    schemabenchNged: { name: 'SchemaBench Structural nGED', unit: 'score', better: 'lower' },
    rschemaHall: { name: 'RSchema Hallucination Rate', unit: '%', better: 'lower' },
    schemabenchHall: { name: 'SchemaBench Hallucination Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.17044');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+V\b/i.test(t.caption) && /Direct Text2Schema/i.test(t.caption));
    if (!tbl) throw new Error('SchemaBridge Table V not found');
    const byModel = new Map<string, { rs?: number; sb?: number; rsNged?: number; sbNged?: number; rsHall?: number; sbHall?: number }>();
    for (const r of tbl.rows) {
      const ds = r[0]?.trim() ?? '';
      const name = r[1]?.trim() ?? '';
      if (!ds || !name || /^Dataset$/i.test(ds) || /^Constructor$/i.test(name) || isRefRow(name)) continue;
      const nged = firstNum(r[2]);
      const hall = firstNum(r[3]);
      const tablesF1 = firstNum(r[4]);
      if (tablesF1 === undefined) continue;
      const rec = byModel.get(name) ?? {};
      if (/^RSchema$/i.test(ds)) { rec.rs = round(tablesF1 * 100, 1); rec.rsNged = nged; rec.rsHall = hall !== undefined ? round(hall * 100, 1) : undefined; }
      else if (/^SchemaBench$/i.test(ds)) { rec.sb = round(tablesF1 * 100, 1); rec.sbNged = nged; rec.sbHall = hall !== undefined ? round(hall * 100, 1) : undefined; }
      byModel.set(name, rec);
    }
    const rows: LeaderboardRow[] = [];
    for (const [name, rec] of byModel) {
      if (rec.rs === undefined || rec.sb === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((rec.rs + rec.sb) / 2, 1),
        metrics: {
          rschemaTablesF1: rec.rs,
          schemabenchTablesF1: rec.sb,
          ...(rec.rsNged !== undefined ? { rschemaNged: rec.rsNged } : {}),
          ...(rec.sbNged !== undefined ? { schemabenchNged: rec.sbNged } : {}),
          ...(rec.rsHall !== undefined ? { rschemaHall: rec.rsHall } : {}),
          ...(rec.sbHall !== undefined ? { schemabenchHall: rec.sbHall } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
