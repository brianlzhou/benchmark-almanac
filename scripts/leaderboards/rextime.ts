import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'rextime',
  paper: '2406.19392',
  terms: 'Results from Table 4 of arXiv:2406.19392. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 reports full-test accuracy for correct answers that also localize the event at IoU of at least 0.5. The paper gives this joint score for two fine-tuned models.',
  stats: {
    mIoU: { name: 'mIoU', unit: '%', better: 'higher' },
    recall1AtIoU03: { name: 'Recall@1 at IoU 0.3', unit: '%', better: 'higher' },
    recall1AtIoU05: { name: 'Recall@1 at IoU 0.5', unit: '%', better: 'higher' },
    vQAAccuracy: { name: 'VQA accuracy', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '96510595b0fabd618d69',
      rows: [5, 6],
      model: 0,
      score: 5,
      figureDigest: '5b0cfaf0f8ba35601492',
      setting: 'Fine-tuned',
      openWeights: true,
      metrics: { mIoU: 1, recall1AtIoU03: 2, recall1AtIoU05: 3, vQAAccuracy: 4 },
    },
  ],
});
