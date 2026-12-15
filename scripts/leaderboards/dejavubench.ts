import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'dejavubench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.10884',
  feed: 'https://arxiv.org/html/2612.10884',
  terms: 'Table 2 from the DejaVuBench paper (arXiv:2612.10884, CC BY 4.0).',
  headline: 'Mean task pass rate across DABStep, PolicyDesk, and APIArch ultra-long-horizon memory suites.',
  stats: {
    dabstep: { name: 'DABStep Pass Rate', unit: '%' },
    policydesk: { name: 'PolicyDesk Pass Rate', unit: '%' },
    apiarch: { name: 'APIArch Pass Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.10884');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Cross-task benchmark results/i.test(t.caption));
    if (!tbl) throw new Error('DejaVuBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    let lastModel = '';
    for (const r of tbl.rows) {
      const mCell = r[0]?.trim() ?? '';
      const arm = r[1]?.trim() ?? '';
      if (!arm || /^arm$/i.test(arm)) continue;
      if (mCell && !isRefRow(mCell)) lastModel = mCell;
      if (!lastModel) continue;
      const dab = firstNum(r[2]);
      const pol = firstNum(r[4]);
      const api = firstNum(r[6]);
      const valid = [dab, pol, api].filter((v): v is number => v !== undefined);
      if (valid.length < 2) continue;
      const mean = round(valid.reduce((a, b) => a + b, 0) / valid.length, 2);
      rows.push({
        model: guardSnapshot(lastModel),
        setting: arm,
        score: mean,
        metrics: {
          ...(dab !== undefined ? { dabstep: dab } : {}),
          ...(pol !== undefined ? { policydesk: pol } : {}),
          ...(api !== undefined ? { apiarch: api } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
