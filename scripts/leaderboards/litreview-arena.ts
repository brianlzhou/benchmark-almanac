import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'litreview-arena',
  paper: '2608.21374',
  terms: 'Results from Table 1 of arXiv:2608.21374. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports the Overall Utility rating from expert comparisons. Token counts combine the tokens the authors measured per query.',
  stats: {
    literatureCoverage: { name: 'Literature coverage', unit: 'elo', better: 'higher' },
    claimSupport: { name: 'Claim support', unit: 'elo', better: 'higher' },
    paperStructure: { name: 'Paper structure', unit: 'elo', better: 'higher' },
    researchSuggestions: { name: 'Research suggestions', unit: 'elo', better: 'higher' },
    queryTokens: { name: 'Tokens per query', unit: 'tokens', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: '2dce248b407f53d44807',
      rows: [2, 3, 4, 5, 7, 8, 9, 10, 11],
      model: 1,
      score: 7,
      figureDigest: '8a710b75b3bfe42a8b61',
      names: { '2': 'GPT-5.2 (agentic)', '8': 'Qwen3 235B (variant unspecified)' },
      metrics: {
        literatureCoverage: 3,
        claimSupport: 4,
        paperStructure: 5,
        researchSuggestions: 6,
        queryTokens: [2, 1, 'kilo'],
      },
    },
  ],
});
