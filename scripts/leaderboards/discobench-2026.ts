import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

function splitPair(cell: string | undefined): [number | undefined, number | undefined] {
  if (!cell) return [undefined, undefined];
  const parts = cell.split('/');
  if (parts.length < 2) return [firstNum(cell), undefined];
  return [firstNum(parts[0]), firstNum(parts[1])];
}

const board: Leaderboard = {
  benchmark: 'discobench-2026',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.27669',
  feed: 'https://arxiv.org/html/2606.27669',
  terms: 'Table 2 from the DiscoBench paper (arXiv:2606.27669, CC BY 4.0).',
  headline: 'End-to-end task accuracy on DiscoBench under Neutral and Guided prompting.',
  stats: {
    checkpointPass: { name: 'Checkpoint Pass Rate', unit: '%' },
    detAcc: { name: 'Ambiguity Detection Accuracy', unit: '%' },
    detF1: { name: 'Ambiguity Detection F1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.27669');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Main results on DiscoBench/i.test(t.caption));
    if (!tbl) throw new Error('DiscoBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const [accN, accG] = splitPair(r[1]);
      const [cpN, cpG] = splitPair(r[2]);
      const [detN, detG] = splitPair(r[3]);
      const [f1N, f1G] = splitPair(r[4]);
      if (accN !== undefined) {
        rows.push({
          model: guardSnapshot(name),
          setting: 'Neutral',
          score: accN,
          metrics: {
            ...(cpN !== undefined ? { checkpointPass: cpN } : {}),
            ...(detN !== undefined ? { detAcc: detN } : {}),
            ...(f1N !== undefined ? { detF1: f1N } : {}),
          },
        });
      }
      if (accG !== undefined) {
        rows.push({
          model: guardSnapshot(name),
          setting: 'Guided',
          score: accG,
          metrics: {
            ...(cpG !== undefined ? { checkpointPass: cpG } : {}),
            ...(detG !== undefined ? { detAcc: detG } : {}),
            ...(f1G !== undefined ? { detF1: f1G } : {}),
          },
        });
      }
    }
    return rows;
  },
};

export default board;
