import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'legaleval-q',
  paper: '2505.24826',
  terms: 'Results from Tables 2, 3 and 6 of arXiv:2505.24826. The paper lists CC BY 4.0.',
  headline:
    'Table 3 ranks models by the stability-adjusted score on LegalEval-Q. It also gives the mean and standard deviation of quality scores on the evaluation set.',
  stats: {
    meanQuality: { name: 'Mean quality', unit: 'score', better: 'higher' },
    deviation: { name: 'Standard deviation', unit: 'score', better: 'lower' },
    medianQuality: {
      name: 'Median quality',
      unit: 'score',
      better: 'higher',
      note: 'Table 6 gives a median for the 128k Kimi entry.',
    },
    trainingMean: {
      name: 'Training mean quality',
      unit: 'score',
      better: 'higher',
      note: 'Table 2 gives the training-set counterpart to the validation mean.',
    },
    validationChange: {
      name: 'Validation minus training mean',
      unit: 'score',
      note: 'Table 2 reports the difference in quality scores.',
    },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '2e85dae4095db2c0471e',
      rows: [2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19],
      model: 0,
      score: 3,
      figureDigest: '354e2f483ab96976a80e',
      names: {
        '2': 'DeepSeek-V3-0324',
        '3': 'QwQ-32B',
        '4': 'DeepSeek-R1 (version unspecified)',
        '9': 'DeepSeek-V3 (old)',
        '10': 'Qwen2.5-32B',
        '13': 'ChatGPT-4o',
        '19': 'Qwen2.5-Math-15B (as printed)',
      },
      metrics: { meanQuality: 1, deviation: 2 },
    },
  ],
};
const source = publishedArxiv(config);
const board: Leaderboard = {
  ...source,
  async fetch() {
    const html = await paperHtml(source.feed);
    const result = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    // Match both the numeric grid and the complete figure, including footnotes.
    function reviewed(anchor: string, digest: string, figureDigest: string) {
      const matches = tables.filter(
        (t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest,
      );
      if (matches.length !== 1) throw new Error('Missing or changed table ' + anchor);
      return matches[0].rows;
    }
    const main = reviewed('S4.T3', '2e85dae4095db2c0471e', '354e2f483ab96976a80e');
    const training = reviewed('S4.T2', 'e3abd48cf58c550611d3', '6b75048319600323e775');
    const context = reviewed('S5.T6', '7c3b450f0eadcbe62780', 'aceeed605edb9d4489a6');

    const trainingRows: Record<string, number> = {
      'Deepseek-v3-0324': 9,
      'Deepseek-R1': 8,
      'Qwen2.5-1.5B': 4,
      'Qwen2.5-0.5B': 3,
    };
    for (const [i, r] of result.entries()) {
      const model = main[config.blocks[0].rows[i]][0];
      if (!r.metrics) throw new Error('Missing LegalEval measures');
      if (model === 'Kimi-128k') {
        const [id, mean, sd, median, adj] = context[3];
        if (id !== 'Kimi_128k' || +mean !== r.metrics.meanQuality || +sd !== r.metrics.deviation || +adj !== r.score)
          throw new Error('Different Kimi context rows');
        r.metrics.medianQuality = Number(median);
      }
      if (trainingRows[model]) {
        const [id, mean, validation, delta] = training[trainingRows[model]];
        if (id !== (model === 'Deepseek-v3-0324' ? 'Deepseek-V3-0324' : model) || +validation !== r.metrics.meanQuality)
          throw new Error('Table 2 validation mismatch');
        r.metrics.trainingMean = Number(mean);
        r.metrics.validationChange = Number(delta);
      }
    }

    return result;
  },
};
export default board;
