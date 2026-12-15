import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'mcphallu',
  paper: '2611.07689',
  terms: 'Results from Table 5, Table 17 of arXiv:2611.07689. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 5 reports overall performance on 358 tasks. The 0 to 1 scale is shown as a percentage. Table 17 gives 95% bootstrap intervals over tasks.',
  parts: {
    branchCollapse: { name: 'Branch collapse', unit: '%', better: 'higher', group: 'Subtype' },
    contextForgetting: { name: 'Context forgetting', unit: '%', better: 'higher', group: 'Subtype' },
    unreachableGoal: { name: 'Unreachable goal', unit: '%', better: 'higher', group: 'Subtype' },
    toolMisuse: { name: 'Tool misuse', unit: '%', better: 'higher', group: 'Subtype' },
    easy: { name: 'Easy', unit: '%', better: 'higher', group: 'Difficulty' },
    medium: { name: 'Medium', unit: '%', better: 'higher', group: 'Difficulty' },
    hard: { name: 'Hard', unit: '%', better: 'higher', group: 'Difficulty' },
  },
  blocks: [
    {
      anchor: 'S5.T5',
      digest: '66138913792b2626404a',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      model: 1,
      score: [2, 100],
      figureDigest: 'a3e03f515ce6fa2da5b9',
      metrics: {
        branchCollapse: [3, 100],
        contextForgetting: [4, 100],
        unreachableGoal: [5, 100],
        toolMisuse: [6, 100],
        easy: [7, 100],
        medium: [8, 100],
        hard: [9, 100],
      },
      supplements: [
        {
          anchor: 'A6.T17',
          digest: 'e400e8bca38b86d8aca3',
          rows: [10, 6, 2, 1, 4, 3, 8, 13, 5, 7, 9, 12, 14, 11],
          model: 0,
          metrics: {},
          low: [1, 100, 'lower'],
          high: [1, 100, 'upper'],
          figureDigest: 'b7cfa4753b6e8a8d1418',
        },
      ],
    },
  ],
});
