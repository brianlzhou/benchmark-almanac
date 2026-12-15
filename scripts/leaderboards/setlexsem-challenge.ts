import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'setlexsem-challenge',
  paper: '2411.07336',
  terms: 'Results from Table 3 of arXiv:2411.07336. The paper lists CC BY 4.0.',
  headline:
    'Table 3 reports mean accuracy across SetLexSem prompts at temperature 0.25, top-k 20 and top-p 0.25. Each configuration has 50 runs. Standard deviation measures sensitivity to prompt variation.',
  stats: {
    deviation: { name: 'Accuracy standard deviation (percentage points)', unit: 'score', better: 'lower' },
    configurations: { name: 'Configurations tested', unit: 'count' },
  },
  blocks: [
    {
      anchor: 'Sx1.T3',
      digest: '83003e3d8a479302e727',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: 1,
      figureDigest: '45dcfdfd1a24f15910cf',
      names: { '4': 'GPT-3.5 (snapshot unspecified)' },
      parameterCounts: { '7': 70 },
      metrics: { deviation: 2, configurations: 3 },
    },
  ],
});
