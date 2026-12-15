import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'bedd-basalt',
  paper: '2312.02405',
  terms: 'Results from Table 3, Table 8 of arXiv:2312.02405. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports normalized TrueSkill over all 3,049 pairwise comparisons. Table 8 describes the judges’ comments for the 394 agent-specific entries. Its sentiment percentages and justification lengths are separate from the rating.',
  stats: {
    positive: { name: 'Positive sentiment', unit: '%' },
    neutral: { name: 'Neutral sentiment', unit: '%' },
    negative: { name: 'Negative sentiment', unit: '%' },
    characters: { name: 'Mean characters in a justification', unit: 'count' },
    charactersSe: { name: 'Standard error of mean characters', unit: 'count' },
    words: { name: 'Mean words in a justification', unit: 'count' },
    wordsSe: { name: 'Standard error of mean words', unit: 'count' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '4a37d4434d4abb102c7a',
      rows: [4, 5, 6],
      model: 0,
      score: 1,
      figureDigest: '900d913f4768fa8f691c',
      supplements: [
        {
          anchor: 'A5.T8',
          digest: 'db59ee425f72b69fced5',
          rows: [6, 7, 5],
          model: 0,
          metrics: {
            positive: 3,
            neutral: 4,
            negative: 5,
            characters: 1,
            charactersSe: [1, 1, 'std'],
            words: 2,
            wordsSe: [2, 1, 'std'],
          },
          figureDigest: '18683c8c827247ecc566',
        },
      ],
    },
  ],
});
