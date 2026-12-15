// The source reports no overall score. The headline is the plain mean of the 7 parts, computed by this importer.
// MoleculeNet benchmarks molecular machine learning models across 17 datasets with different metrics (AUC-ROC, AUC-PRC, RMSE and MAE).
// Tables 5 and 6 report test-set AUC-ROC scores (0 to 1, higher is better) across 7 classification datasets (HIV, BACE, BBBP, Tox21, ToxCast, SIDER and ClinTox) for 8 models with complete coverage (RF is omitted because it lacks HIV and ToxCast).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1703.00564';
const r4 = (v: number) => Math.round(v * 10000) / 10000;

const DATASETS: [string, string][] = [
  ['HIV', 'HIV'],
  ['BACE', 'BACE'],
  ['BBBP', 'BBBP'],
  ['Tox21', 'Tox21'],
  ['ToxCast', 'ToxCast'],
  ['SIDER', 'SIDER'],
  ['ClinTox', 'ClinTox'],
];

function meanVal(cell: string | undefined): number | undefined {
  return num((cell ?? '').split(/\\pm|±/)[0]);
}

const board: Leaderboard = {
  benchmark: 'moleculenet',
  static: 'paper',
  url: 'https://arxiv.org/abs/1703.00564',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1703.00564 with robots.txt allowing HTML access.',
  headline: 'MoleculeNet evaluates tasks with different metrics and no combined total, so this is the plain mean of test AUC-ROC across the seven ROC-AUC classification datasets from Tables 5 and 6 for the eight full-coverage models.',
  parts: Object.fromEntries(DATASETS.map(([k, name]) => [k.toLowerCase(), { name: `${name} (AUC-ROC)`, unit: 'score', better: 'higher' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t5 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[4] === 'Test' && g.some((r) => r[0] === 'HIV') && g.some((r) => r[0] === 'BACE'));
    const t6 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[4] === 'Test' && g.some((r) => r[0] === 'BBBP') && g.some((r) => r[0] === 'ClinTox'));
    if (!t5 || !t6) throw new Error('MoleculeNet Tables 5 and 6 not found');

    const wanted = new Set(DATASETS.map(([k]) => k));
    const byModel = new Map<string, Record<string, number>>();
    for (const table of [t5, t6]) {
      for (const r of table.slice(1)) {
        const ds = (r[0] ?? '').trim();
        const model = (r[1] ?? '').trim();
        const val = meanVal(r[4]);
        if (!wanted.has(ds) || !model || val === undefined) continue;
        const rec = byModel.get(model) ?? {};
        rec[ds.toLowerCase()] = val;
        byModel.set(model, rec);
      }
    }

    const keys = DATASETS.map(([k]) => k.toLowerCase());
    const rows: LeaderboardRow[] = [];
    for (const [model, metrics] of byModel.entries()) {
      if (keys.some((k) => metrics[k] === undefined)) continue;
      const vals = keys.map((k) => metrics[k]);
      rows.push({
        model,
        score: r4(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 8);
  },
};

export default board;
