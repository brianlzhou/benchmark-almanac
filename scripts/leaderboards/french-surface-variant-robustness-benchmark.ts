import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'french-surface-variant-robustness-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.33493',
  feed: 'https://arxiv.org/html/2610.33493',
  terms: 'Table 4 from the French Surface-Variant Robustness Benchmark paper (arXiv:2610.33493, CC BY 4.0).',
  headline: 'Accuracy on 3,360 French test triplets under High surface-variant perturbation.',
  stats: {
    origAcc: { name: 'Original Accuracy', unit: '%' },
    lowAcc: { name: 'Low Perturbation Accuracy', unit: '%' },
    highEce: { name: 'High Perturbation ECE', unit: '%', better: 'lower' },
    highBrier: { name: 'High Perturbation Brier', unit: 'brier', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.33493');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /3,360 test triplets/i.test(t.caption));
    if (!tbl) throw new Error('French surface-variant Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const origAcc = firstNum(r[1]);
      const lowAcc = firstNum(r[5]);
      const highAcc = firstNum(r[9]);
      const highEce = firstNum(r[10]);
      const highBrier = firstNum(r[11]);
      if (highAcc === undefined || origAcc === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: highAcc,
        metrics: {
          origAcc,
          ...(lowAcc !== undefined ? { lowAcc } : {}),
          ...(highEce !== undefined ? { highEce } : {}),
          ...(highBrier !== undefined ? { highBrier } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
