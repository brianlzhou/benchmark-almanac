import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'wikicontradict',
  paper: '2406.13805',
  terms: 'Results from Table 5 of arXiv:2406.13805. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 5 reports the percentage of fully correct responses across 253 instances under prompt 5. The authors caution that the Llama 3 judge may overestimate Mistral’s performance.',
  parts: {
    explicit1: { name: 'Explicit conflicts, correct', unit: '%', better: 'higher', group: 'Explicit contradictions' },
    explicit2: { name: 'Explicit conflicts, partially correct', unit: '%', group: 'Explicit contradictions' },
    explicit3: { name: 'Explicit conflicts, incorrect', unit: '%', better: 'lower', group: 'Explicit contradictions' },
    implicit1: { name: 'Implicit conflicts, correct', unit: '%', better: 'higher', group: 'Implicit contradictions' },
    implicit2: { name: 'Implicit conflicts, partially correct', unit: '%', group: 'Implicit contradictions' },
    implicit3: { name: 'Implicit conflicts, incorrect', unit: '%', better: 'lower', group: 'Implicit contradictions' },
  },
  stats: { partial: { name: 'Partially correct', unit: '%' }, incorrect: { name: 'Incorrect', unit: '%', better: 'lower' } },
  blocks: [
    {
      anchor: 'S5.T5',
      digest: 'fcb50a295ed812be4ba3',
      rows: [2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 1,
      figureDigest: '704b6b4360d94197c7a4',
      names: {
        '2': 'Mistral-7B-Instruct (version unspecified)',
        '3': 'Llama-3-70B-Instruct',
        '4': 'Llama-3-8B-Instruct',
        '5': 'Mixtral-8x7B-Instruct',
      },
      setting: 'Prompt 5, Llama-3-70B-Instruct judge',
      parameterCounts: { '2': 7, '3': 70, '4': 8, '7': 13 },
      metrics: {
        explicit1: 4,
        explicit2: 5,
        explicit3: 6,
        implicit1: 7,
        implicit2: 8,
        implicit3: 9,
        partial: 2,
        incorrect: 3,
      },
    },
  ],
});
