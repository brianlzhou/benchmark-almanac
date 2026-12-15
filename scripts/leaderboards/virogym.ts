// ViroGym (arXiv:2603.06740, NeurIPS 2026 Spotlight): viral protein language model benchmark covering 79 DMS
// assays, 21 influenza neutralization assays and real-world SARS-CoV-2 pandemic mutation forecasting on GISAID.
// Parses the full 25-model summary table (Table 18 in HTML). Because the paper reports no single scalar aggregate
// across all three task suites, headline score is the plain mean of the three task Spearman correlations.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2603.06740';
const r4 = (v: number) => Math.round(v * 10000) / 10000;

const board: Leaderboard = {
  benchmark: 'virogym',
  static: 'paper',
  url: 'https://arxiv.org/abs/2603.06740',
  feed: `${FEED} (full 25-model DMS, Neutralization and GISAID table)`,
  terms: 'arXiv HTML rendering of the ViroGym paper, published by the authors on arXiv.',
  headline: 'The paper reports no single overall aggregate across all three task suites, so this is the plain mean of DMS, influenza neutralization and GISAID pandemic Spearman correlations.',
  parts: {
    dmsSpearman: { name: 'DMS Spearman', group: 'DMS', unit: 'score', better: 'higher' },
    dmsRecall: { name: 'DMS Top-10% Recall', group: 'DMS', unit: 'score', better: 'higher' },
    neutralizationSpearman: { name: 'Influenza Neutralization Spearman', group: 'Neutralization', unit: 'score', better: 'higher' },
    gisaidSpearman: { name: 'SARS-CoV-2 GISAID Spearman', group: 'Pandemic', unit: 'score', better: 'higher' },
    gisaidRecall: { name: 'SARS-CoV-2 GISAID Recall', group: 'Pandemic', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);
    const tbl = tbls.find(
      (g) => g.length >= 25 && g[0]?.some((c) => /DMS/.test(c)) && g[0]?.some((c) => /GISAID/.test(c)) && g[1]?.[0] === 'Model Name',
    );
    if (!tbl) throw new Error('ViroGym full 25-model summary table not found');
    if (tbl[1].join('|') !== 'Model Name|Recall|Std.|Spearman|Std.|Spearman|Std.|Recall|Spearman') {
      throw new Error('Unexpected ViroGym spread columns');
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const model = r[0]?.trim();
      const dmsRecall = numberCell(r[1] ?? '');
      const dmsSpearman = numberCell(r[3] ?? '');
      const neutSpearman = numberCell(r[5] ?? '');
      const gisaidRecall = numberCell(r[7] ?? '');
      const gisaidSpearman = numberCell(r[8] ?? '');
      if (!model || !Number.isFinite(dmsSpearman) || !Number.isFinite(neutSpearman) || !Number.isFinite(gisaidSpearman)) continue;
      // Standard deviations are reported for three individual metrics only.
      const [dmsRecallStd, dmsSpearmanStd, neutralizationSpearmanStd] = [2, 4, 6].map(i => {
        if (!/^\d+(?:\.\d+)?$/.test(r[i] ?? '')) throw new Error('Invalid ViroGym standard deviation');
        return Number(r[i]);
      });

      rows.push({
        model,
        score: r4((dmsSpearman + neutSpearman + gisaidSpearman) / 3),
        metrics: {
          dmsRecallStd,
          dmsSpearmanStd,
          neutralizationSpearmanStd,
          dmsSpearman,
          ...(Number.isFinite(dmsRecall) ? { dmsRecall } : {}),
          neutralizationSpearman: neutSpearman,
          gisaidSpearman,
          ...(Number.isFinite(gisaidRecall) ? { gisaidRecall } : {}),
        },
      });
    }

    return checked(rows, 25);
  },
};

export default board;
