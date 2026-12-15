import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchFirstOk, firstNum, guardSnapshot, isRefRow, parseMdTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'cte-bench',
  static: 'paper',
  url: 'https://github.com/XinRanZh/cte-bench-evaluation-code',
  feed: 'https://raw.githubusercontent.com/XinRanZh/cte-bench-evaluation-code/main/README.md',
  terms: 'Reference evaluation table from the CTE-Bench GitHub repository README.',
  headline: 'Effect-step validity match rate on Core-v1 under TF-1step sliding K=20 evaluation.',
  stats: {
    noEffectVm: { name: 'No-Effect VM', unit: '%' },
    overPrediction: { name: 'Over-Prediction Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { text } = await fetchFirstOk([
      this.feed,
      'https://raw.githubusercontent.com/XinRanZh/cte-bench-evaluation-code/master/README.md',
    ]);
    const tables = parseMdTables(text);
    const tbl = tables.find((t) => t[0]?.some((c) => /effect-step VM/i.test(c)) && t[0]?.some((c) => /no-effect VM/i.test(c)));
    if (!tbl) throw new Error('CTE-Bench README table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const eff = firstNum(r[1]);
      const noEff = firstNum(r[2]);
      const over = firstNum(r[3]);
      if (eff === undefined) continue;
      // The README specifies scenario bootstrap intervals but no confidence level.
      // Keep the named endpoints for each split instead of implying 95% for the headline.
      const bounds = (s: string) => s.match(/\[([\d.]+),\s*([\d.]+)\]/);
      const core = bounds(r[1]);
      const noEffect = bounds(r[2]);
      rows.push({
        model: guardSnapshot(name),
        score: eff,
        metrics: {
          ...(core ? { effectBootstrapLow: Number(core[1]), effectBootstrapHigh: Number(core[2]) } : {}),
          ...(noEffect ? { noEffectBootstrapLow: Number(noEffect[1]), noEffectBootstrapHigh: Number(noEffect[2]) } : {}),
          ...(noEff !== undefined ? { noEffectVm: noEff } : {}),
          ...(over !== undefined ? { overPrediction: over } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
