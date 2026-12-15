// Hasan and Adnan, ICPR 2024, EMPATH, doi:10.1007/978-3-031-78305-0_23, Abstract paragraph 1, SignBD-Word and SignBD-Word-90.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://doi.org/10.1007/978-3-031-78305-0_23';

export default {
  benchmark: 'signbd-word',
  url: 'https://link.springer.com/chapter/10.1007/978-3-031-78305-0_23',
  feed,
  host: 'Hasan and Adnan',
  static: 'paper',
  terms: 'Hasan and Adnan publish the numerical results in the public abstract of their ICPR chapter on Springer Nature Link.',
  headline: 'The score is recognition accuracy on the full SignBD-Word vocabulary. SignBD-Word-90 uses the smaller two-handed selection.',
  stats: {
    word90: { name: 'SignBD-Word-90 accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const abstract = text(await fetchText(feed));
    const result = abstract.match(/([\d.]+)% on SignBD-Word-90 \(previously best at [\d.]+%\), ([\d.]+)% on SignBD-Word \(previously best at [\d.]+%\)/);
    if (!result || !abstract.includes('we introduce EMPATH')) throw new Error('Missing paired SignBD-Word accuracies');
    return checked([{
      model: 'EMPATH', score: numberIn(result[2]), metrics: { word90: numberIn(result[1]) },
    }]);
  },
} satisfies Leaderboard;
