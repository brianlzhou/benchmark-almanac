import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';

const feed = 'https://arxiv.org/html/2408.11481';
const comparison = 'https://arxiv.org/html/2505.19535';
const original = 'Sun et al. · VE-Bench DB, 10-fold';
const ablation = original + ' · VE-Bench QA ablation · ';
const metrics = { pearsonCorrelation: 3, kendallCorrelation: 4, rmse: 5 };

export default {
  benchmark: 've-bench-video-editing',
  static: 'paper',
  url: 'https://arxiv.org/abs/2408.11481',
  feed,
  terms: 'Sun et al. report VE-Bench DB results in Tables 2–3 of arXiv:2408.11481v2, and Wang et al. report TDVE-Assessor in Table 4 of arXiv:2505.19535v1 (CC BY 4.0).',
  headline: 'Spearman correlation measures how closely each quality assessor agrees with human ratings of edited videos on VE-Bench DB. Sun et al. use ten folds. Wang et al. report a separate cross-dataset evaluation.',
  stats: {
    pearsonCorrelation: { name: 'Pearson correlation', unit: 'score', better: 'higher' },
    kendallCorrelation: { name: 'Kendall rank correlation', unit: 'score', better: 'higher' },
    rmse: { name: 'Root mean square error', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    if (!html.includes('arXiv:2408.11481v2 ') || !html.includes('10-fold validation training on the VE-Bench DB')) {
      throw new Error('VE-Bench DB: changed assessment protocol');
    }
    const main = publishedRows(html, [{
      anchor: 'Sx4.T2', digest: 'ed819b40e891b7da778b', figureDigest: '864a7382b5356134563a',
      rows: [2, 3, 4, 5, 6, 7, 8], model: 1, score: 2, metrics,
      names: { 2: 'CLIP-F', 3: 'S_edit', 4: 'PickScore', 5: 'FastVQA', 6: 'StableVQA', 7: 'DOVER', 8: 'VE-Bench QA' },
      settings: {
        2: original + ' · zero-shot', 3: original + ' · zero-shot', 4: original + ' · zero-shot',
        5: original + ' · fine-tuned', 6: original + ' · fine-tuned', 7: original + ' · fine-tuned',
        8: original,
      },
    }]);
    // Table 3 uses the same full database. Its DOVER and final configurations repeat Table 2.
    // Temporal/None and Fusion/None repeat all four measurements of the preceding rows.
    const variants = publishedRows(html, [{
      anchor: 'Sx4.T3', digest: 'c57ca1ebb844edb0a472', figureDigest: '95f5ad6675faafa65b71',
      rows: [2, 3, 5, 6, 7, 9, 11], model: 1, score: 2, metrics,
      names: {
        2: 'VE-Bench QA', 3: 'VE-Bench QA', 5: 'VE-Bench QA', 6: 'VE-Bench QA',
        7: 'VE-Bench QA', 9: 'VE-Bench QA', 11: 'VE-Bench QA',
      },
      settings: {
        2: ablation + 'Text, CLIP', 3: ablation + 'Text, BLIP',
        5: ablation + 'Temporal, VSwin', 6: ablation + 'Temporal, MVD', 7: ablation + 'Temporal, Uformer',
        9: ablation + 'Fusion, MCA', 11: ablation + 'Param., w/o',
      },
    }]);
    const second = await paperHtml(comparison);
    if (!second.includes('arXiv:2505.19535v1 ') || !second.includes('Cross-dataset evaluation')) {
      throw new Error('VE-Bench DB: changed TDVE-Assessor evaluation');
    }
    // Only the left block is VE-Bench DB. The first seven tuples reproduce Sun et al.
    const cross = publishedRows(second, [{
      anchor: 'S5.T4', digest: '52192ffb2f2c15c72fcc', figureDigest: 'be206c14436aa46429d4',
      rows: [9], model: 0, score: 1, names: { 9: 'TDVE-Assessor' },
      setting: 'Wang et al. · VE-Bench DB, cross-dataset evaluation',
      metrics: { pearsonCorrelation: 2, kendallCorrelation: 3 },
    }]);
    return [
      ...main.map(row => ({ ...row, link: feed + '#Sx4.T2' })),
      ...variants.map(row => ({ ...row, link: feed + '#Sx4.T3' })),
      ...cross.map(row => ({ ...row, link: comparison + '#S5.T4' })),
    ];
  },
} satisfies Leaderboard;
