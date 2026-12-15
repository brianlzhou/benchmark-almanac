// Laippala et al., doi:10.1007/s10579-022-09624-1, section 6.1, first paragraph and Table 4 caption. The authors state 68% micro F1 and 75% PR-AUC for BERT Large on propagated data. The conclusion repeats 68%.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://doi.org/10.1007/s10579-022-09624-1';

export default {
  benchmark: 'core-english-web-register-identification',
  url: 'https://link.springer.com/article/10.1007/s10579-022-09624-1#Sec16',
  feed,
  static: 'paper',
  terms: 'The authors publish the experiment and its main result in the open article in Language Resources and Evaluation.',
  headline: 'The authors report micro F1 on the original English CORE test set with propagated register labels. They average three training runs and report this result to whole percentages.',
  stats: {
    prAuc: { name: 'Precision-recall AUC', unit: '%', better: 'higher' },
  },
  async fetch() {
    const article = text(await fetchText(feed));
    const result = article.match(/highest F1-score of ([\d.]+)% and PR-AUC of ([\d.]+)% were achieved using the propagated data version and BERT Large/);
    if (!result || !article.includes('The classification results for the different models and datasets (micro-average)') ||
        !article.includes('training, development, and test sets, here with a 70%, 10%, and 20% split') ||
        !article.includes('three different model trainings with the same hyperparameters')) {
      throw new Error('CORE article no longer identifies the full test result');
    }
    return checked([{
      model: 'BERT Large', setting: 'Propagated register labels', trials: 3,
      score: numberIn(result[1]), metrics: { prAuc: numberIn(result[2]) },
    }]);
  },
} satisfies Leaderboard;
