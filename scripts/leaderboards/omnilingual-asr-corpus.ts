import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'omnilingual-asr-corpus',
  paper: '2511.09690',
  terms: 'Results from Table 24 of arXiv:2511.09690. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 24 gives mean character error rate across languages on the Omnilingual ASR Corpus test set. All encoders use CTC fine-tuning on AllASR. Lower is better.',
  blocks: [
    {
      anchor: 'S5.T24',
      digest: '559aa3e2374e5830ea82',
      rows: [2, 3, 4, 5, 6, 8, 9, 10, 11],
      model: 0,
      score: 5,
      figureDigest: '3644f99ff698a7cd92e4',
      setting: 'CTC fine-tuning on AllASR',
      parameterCounts: {
        '2': 0.317,
        '3': 0.965,
        '4': 2.162,
        '5': 0.317,
        '6': 0.965,
        '8': 0.317,
        '9': 0.965,
        '10': 3.046,
        '11': 6.488,
      },
    },
  ],
});
