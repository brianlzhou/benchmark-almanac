// The source reports no overall score. The headline is the plain mean of the 10 parts, computed by this importer.
// LAB-Bench DbQA: Appendix Tables 2, 3 and 4 give accuracy, precision and coverage for the 10 DbQA subtasks across 7 models (skipping Human).
// Fractions are scaled to percentages, and the headline is the unweighted mean across all 10 DbQA subtasks matching the paper's equal-subtask convention.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2407.10362';
const r2 = (v: number) => Math.round(v * 100) / 100;

const SUBTASKS: [string, string][] = [
  ['DbQA_dga_task-v1', 'DGA'],
  ['DbQA_gene_location_task-v1', 'Gene location'],
  ['DbQA_mirna_targets_task-v1', 'miRNA targets'],
  ['DbQA_mouse_tumor_gene_sets-v1', 'Mouse tumor gene sets'],
  ['DbQA_oncogenic_signatures_task-v1', 'Oncogenic signatures'],
  ['DbQA_tfbs_GTRD_task-v1', 'TFBS GTRD'],
  ['DbQA_variant_from_sequence_task-v1', 'Variant from sequence'],
  ['DbQA_variant_multi_sequence_task-v1', 'Variant multi sequence'],
  ['DbQA_vax_response_task-v1', 'Vax response'],
  ['DbQA_viral_ppi_task-v1', 'Viral PPI'],
];

const board: Leaderboard = {
  benchmark: 'lab-bench-dbqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2407.10362',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2407.10362 with robots.txt allowing HTML access.',
  aliases: {
    'Meta-Llama-3-70B-Instruct': 'llama-3-70b',
  },
  headline: 'Appendix Table 2 reports accuracy for each of the ten DbQA subtasks without a separate category total, so this is the plain mean of all ten DbQA subtask accuracies scaled to percent.',
  parts: Object.fromEntries(SUBTASKS.map(([k, name]) => [k, { name, unit: '%', better: 'higher' }])),
  stats: {
    precision: { name: 'Mean precision', unit: '%', better: 'higher' },
    coverage: { name: 'Mean coverage', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const matching = ts.filter((g) => g[0]?.[2] === 'claude-3-5-sonnet-20240620' && g.length === 32);
    if (matching.length !== 3) throw new Error('LAB-Bench accuracy, precision and coverage tables missing');
    const [accT, precT, covT] = matching;

    const rows: LeaderboardRow[] = [];
    for (let col = 2; col < accT[0].length; col++) {
      const model = (accT[0][col] ?? '').trim();
      if (!model || /^Human$/i.test(model)) continue;
      const accs: number[] = [];
      const precs: number[] = [];
      const covs: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [key] of SUBTASKS) {
        const ra = accT.find((r) => r[0] === key);
        const rp = precT.find((r) => r[0] === key);
        const rc = covT.find((r) => r[0] === key);
        const va = num(ra?.[col]);
        const vp = num(rp?.[col]);
        const vc = num(rc?.[col]);
        if (va === undefined || vp === undefined || vc === undefined) throw new Error(`LAB-Bench DbQA missing ${key}`);
        accs.push(va * 100);
        precs.push(vp * 100);
        covs.push(vc * 100);
        metrics[key] = r2(va * 100);
      }
      metrics.precision = r2(precs.reduce((a, b) => a + b, 0) / precs.length);
      metrics.coverage = r2(covs.reduce((a, b) => a + b, 0) / covs.length);
      rows.push({
        model,
        score: r2(accs.reduce((a, b) => a + b, 0) / accs.length),
        metrics,
      });
    }
    return checked(rows, 7);
  },
};

export default board;
