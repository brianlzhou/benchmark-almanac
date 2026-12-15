import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'move-german-public-sector',
  paper: '2606.13111',
  terms: 'Results from Table 13 of arXiv:2606.13111. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 13 gives the combined performance score for the ten lowest-energy models. It averages summarization, question answering and topic extraction. The remaining 29 models have no combined result in this table.',
  stats: {
    energy: { name: 'Energy per query (Wh)', unit: 'score', better: 'lower' },
    sustainability: { name: 'Sustainability score', unit: 'score', better: 'higher' },
    energyRank: { name: 'Rank by energy consumption', unit: 'count', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S5.T13',
      digest: '15a3e8e55f3f5ae699d6',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 1,
      score: 3,
      figureDigest: 'd4106ddcf3ba3e7d4806',
      names: {
        '2': 'Gemma2 2B (variant unspecified)',
        '3': 'Gemma2 9B (variant unspecified)',
        '4': 'EuroLLM 9B (variant unspecified)',
        '5': 'Gemma3 4B (variant unspecified)',
        '6': 'Mistral 7B v0.3 (variant unspecified)',
        '7': 'Llama 3.2 3B (variant unspecified)',
        '9': 'Mistral Nemo 12B (variant unspecified)',
        '10': 'Smollm 1.7B (variant unspecified)',
      },
      metrics: { energy: 2, sustainability: 4, energyRank: 0 },
    },
  ],
});
