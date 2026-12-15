// Hasan and Adnan, ICPR 2024, EMPATH, doi:10.1007/978-3-031-78305-0_23, Abstract paragraph 3, full INCLUDE and INCLUDE-50.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://doi.org/10.1007/978-3-031-78305-0_23';

export default {
  benchmark: 'include-indian-sign-language',
  url: 'https://link.springer.com/chapter/10.1007/978-3-031-78305-0_23',
  feed,
  host: 'Hasan and Adnan',
  static: 'paper',
  terms: 'Hasan and Adnan publish the numerical results in the public abstract of their ICPR chapter on Springer Nature Link.',
  headline: 'The score is accuracy on the full INCLUDE vocabulary. The authors report a separate result for INCLUDE-50.',
  stats: {
    include50: { name: 'INCLUDE-50 accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const abstract = text(await fetchText(feed));
    const result = abstract.match(/([\d.]+)% on INCLUDE-50, ([\d.]+)% on INCLUDE, and [\d.]+% on the MSL Medical Dataset/);
    if (!result || !abstract.includes('EMPATH demonstrates its broad applicability')) {
      throw new Error('Missing paired EMPATH accuracies');
    }
    return checked([{
      model: 'EMPATH', score: numberIn(result[2]), metrics: { include50: numberIn(result[1]) },
    }]);
  },
} satisfies Leaderboard;
