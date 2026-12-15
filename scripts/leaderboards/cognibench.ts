import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'cognibench',
  paper: '2505.20767',
  terms: 'Results from Table 3 of arXiv:2505.20767. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 3 reports sentence-level F1 for hallucination detection on CogniBench. The authors also report factual and cognitive hallucination scores. The auto-labeling pipeline is a separate system.',
  parts: {
    factualHallucinations: { name: 'Factual hallucinations' },
    cognitiveHallucinations: { name: 'Cognitive hallucinations' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: 'b9277f9f8ff5ef5464db',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 1,
      score: 2,
      figureDigest: '6a15648d4392130e25f7',
      names: {
        '1': 'ChatGPT 3.5 (version unspecified)',
        '2': 'ChatGPT 4 (version unspecified)',
        '3': 'Tasksource (COLING 2024)',
        '4': 'SelfCheckGPT (EMNLP 2023)',
        '5': 'Fava (CoLM 2024)',
        '6': 'RAGTruth (ACL 2024)',
        '7': 'CogniBench Auto-Labeling',
        '8': 'CogniDet 8B',
      },
      parameterCounts: { '8': 8 },
      metrics: { factualHallucinations: 3, cognitiveHallucinations: 4 },
    },
  ],
});
