import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 't2vphysbench',
  paper: '2505.00337',
  terms: 'Results from Tables 1 through 3 of arXiv:2505.00337. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports the human rating across three groups of physical principles. Table 3 gives the same ratings for a separate counterfactual prompt condition.',
  parts: {
    newton: { name: 'Newton', unit: 'score', better: 'higher' },
    conservation: { name: 'Conservation', unit: 'score', better: 'higher' },
    phenomena: { name: 'Phenomena', unit: 'score', better: 'higher' },
    counterfactualNewton: {
      name: 'Counterfactual · Newton',
      unit: 'score',
      better: 'higher',
      group: 'Counterfactual prompts',
    },
    counterfactualConservation: {
      name: 'Counterfactual · Conservation',
      unit: 'score',
      better: 'higher',
      group: 'Counterfactual prompts',
    },
    counterfactualPhenomena: {
      name: 'Counterfactual · Phenomena',
      unit: 'score',
      better: 'higher',
      group: 'Counterfactual prompts',
    },
  },
  stats: { counterfactualMean: { name: 'Counterfactual mean', unit: 'score', better: 'higher' } },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '65b7f1b5cb876d1f7739',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 4,
      figureDigest: '847dfc9074f490c6facf',
      metrics: { newton: 1, conservation: 2, phenomena: 3 },
      supplements: [
        {
          anchor: 'S4.T3',
          digest: '89854cf62613799d309a',
          rows: [5, 9, 2, 8, 6, 10, 3, 1, 7, 4],
          model: 0,
          metrics: {
            counterfactualNewton: 1,
            counterfactualConservation: 2,
            counterfactualPhenomena: 3,
            counterfactualMean: 4,
          },
          figureDigest: 'b8cc899419d1467c4639',
        },
      ],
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
    const models = reviewed('S3.T1', 'c6d6663f8b305c49b35f', 'be926bd4510598f77964');
    const ratings = reviewed('S4.T2', '65b7f1b5cb876d1f7739', '847dfc9074f490c6facf');

    const names = models.slice(1).map((r) => r[0]);
    if (new Set(names).size !== names.length || names.length !== result.length)
      throw new Error('T2V model list changed');
    for (const [i, row] of result.entries()) {
      const label = ratings[config.blocks[0].rows[i]][0];
      const sourceRow = names.indexOf(label);
      if (sourceRow < 0) throw new Error('Missing Table 1 model ' + label);
      const [, , size, , open] = models[sourceRow + 1];
      if (open !== 'Yes' && open !== 'No') throw new Error('Unclear openness for ' + label);
      row.open = open === 'Yes';
      if (size === 'N/A') continue;
      const match = size.match(/^(\d+(?:\.\d+)?)B$/);
      if (!match || !(Number(match[1]) > 0)) throw new Error('Unclear parameter count for ' + label);
      row.params = Number(match[1]);
    }

    return result;
  },
};
export default board;
