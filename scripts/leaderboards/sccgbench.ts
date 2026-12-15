import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'sccgbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.12920',
  feed: 'https://arxiv.org/html/2610.12920',
  terms: 'Table VII from the SCCG-Bench paper (arXiv:2610.12920, CC BY 4.0).',
  headline: 'Robust executable service-call pass rate across intent-only and retrieval-augmented generation settings.',
  stats: {
    mockPass: { name: 'Mock Pass Rate', unit: '%' },
    hostAcc: { name: 'Host Accuracy', unit: '%' },
    endpointAcc: { name: 'Endpoint Accuracy', unit: '%' },
    paramF1: { name: 'Parameter F1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.12920');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+VII\b/i.test(t.caption) && /Information-Augmentation/i.test(t.caption));
    if (!tbl) throw new Error('SCCG-Bench Table VII not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      const setting = r[1]?.trim() ?? '';
      if (!name || !setting || /^Model$/i.test(name) || /oracle/i.test(setting) || isRefRow(name)) continue;
      const host = firstNum(r[2]);
      const endpoint = firstNum(r[3]);
      const paramF1 = firstNum(r[4]);
      const mock = firstNum(r[5]);
      const robust = firstNum(r[6]);
      if (robust === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        setting,
        score: robust,
        metrics: {
          ...(mock !== undefined ? { mockPass: mock } : {}),
          ...(host !== undefined ? { hostAcc: host } : {}),
          ...(endpoint !== undefined ? { endpointAcc: endpoint } : {}),
          ...(paramF1 !== undefined ? { paramF1 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
