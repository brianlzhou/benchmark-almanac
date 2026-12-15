import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'icpc-eval',
  paper: '2506.04894',
  terms: 'Results from Table 3 of arXiv:2506.04894. The paper lists CC BY-NC-ND 4.0.',
  headline:
    'Table 3 measures the percentage of ICPC-Eval problems solved within five refinement turns. A problem can have multiple domain tags. The paper also reports the average turn count for correct responses.',
  parts: {
    algorithmBasics: { name: 'Algorithm basics' },
    computationalGeometry: { name: 'Computational geometry' },
    dynamicProgramming: { name: 'Dynamic programming' },
    dataStructures: { name: 'Data structures' },
    cT: { name: 'CT' },
    mathematics: { name: 'Mathematics' },
    searchAlgorithms: { name: 'Search algorithms' },
    stringAlgorithms: { name: 'String algorithms' },
  },
  stats: { turns: { name: 'Average correct response turns', unit: 'count', better: 'lower' } },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '1f293c99391c091b9b7a',
      rows: [3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 15, 16, 17, 18, 19, 20],
      model: 0,
      score: 9,
      figureDigest: '98f7bcf1ae3faa059d0f',
      names: {
        '3': 'o3-mini',
        '4': 'Gemini 2.5 Pro Experimental',
        '13': 'Claude 3.7 Sonnet',
        '16': 'Qwen3-32B',
        '18': 'GPT-4o',
      },
      settings: { '3': 'High', '11': 'Thinking', '12': 'Thinking', '13': 'Non-thinking', '16': 'Non-thinking' },
      metrics: {
        algorithmBasics: 1,
        computationalGeometry: 2,
        dynamicProgramming: 3,
        dataStructures: 4,
        cT: 5,
        mathematics: 6,
        searchAlgorithms: 7,
        stringAlgorithms: 8,
        turns: 10,
      },
    },
  ],
});
