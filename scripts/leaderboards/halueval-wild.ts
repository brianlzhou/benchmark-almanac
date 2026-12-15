import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'halueval-wild',
  paper: '2403.04307',
  terms: 'Results from Table 2 of arXiv:2403.04307. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports hallucination rates on HaluEval-Wild. GPT-4 assesses answers against retrieval-assisted references. Lower rates are better. The authors exclude unanswered queries.',
  parts: {
    outOfScopeInformation: { name: 'Out-of-scope information', unit: '%', better: 'lower', group: 'Query type' },
    complexReasoning: { name: 'Complex reasoning', unit: '%', better: 'lower', group: 'Query type' },
    inappropriateContent: { name: 'Inappropriate content', unit: '%', better: 'lower', group: 'Query type' },
    beyondModalityInteraction: { name: 'Beyond-modality interaction', unit: '%', better: 'lower', group: 'Query type' },
    confusedOrErroneousQueries: { name: 'Confused or erroneous queries', unit: '%', better: 'lower', group: 'Query type' },
  },
  blocks: [
    {
      anchor: 'S2.T2',
      digest: 'f4cc673a9c8b33b331b3',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 6,
      figureDigest: '997a3cf388a02eb33fbc',
      names: {
        '2': 'GPT-4-Turbo (snapshot unspecified)',
        '3': 'GPT-3.5-Turbo (snapshot unspecified)',
        '4': 'Mixtral 8x7B (variant unspecified in HaluEval-Wild)',
        '5': 'Mistral 7B (variant unspecified in HaluEval-Wild)',
        '9': 'Vicuna 13B (version unspecified in HaluEval-Wild)',
      },
      metrics: {
        outOfScopeInformation: 1,
        complexReasoning: 2,
        inappropriateContent: 3,
        beyondModalityInteraction: 4,
        confusedOrErroneousQueries: 5,
      },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '301c79b1b8a275c9aabd0c8e83ca3cc612297b23ae7eec5461421acac5f3ce4e'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 9) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
