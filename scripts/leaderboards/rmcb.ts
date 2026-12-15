import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'rmcb',
  paper: '2601.08134',
  terms: 'Results from Table 2 of arXiv:2601.08134. The paper lists CC BY 4.0.',
  headline:
    'Table 2 gives AUROC for each confidence estimator. The authors average over datasets within each language model, then over models. Lower calibration error is better.',
  stats: {
    metric1: { name: 'Expected calibration error', unit: 'score', better: 'lower' },
    sd1: { name: 'Expected calibration error standard deviation', unit: 'score' },
    metric2: { name: 'Brier score', unit: 'score', better: 'lower' },
    sd2: { name: 'Brier score standard deviation', unit: 'score' },
    metric3: { name: 'Accuracy', unit: 'score', better: 'higher' },
    sd3: { name: 'Accuracy standard deviation', unit: 'score' },
    metric4: { name: 'F1', unit: 'score', better: 'higher' },
    sd4: { name: 'F1 standard deviation', unit: 'score' },
    metric5: { name: 'Specificity', unit: 'score', better: 'higher' },
    sd5: { name: 'Specificity standard deviation', unit: 'score' },
    metric6: { name: 'Area under precision and recall curve', unit: 'score', better: 'higher' },
    sd6: { name: 'Area under precision and recall curve standard deviation', unit: 'score' },
    sd7: { name: 'AUROC standard deviation', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: 'beb4b8864df5ff42fcb2',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 7,
      figureDigest: '98fef2cfe9b99e4bc9ea',
      metrics: {
        metric1: 1,
        sd1: [1, 1, 'std'],
        metric2: 2,
        sd2: [2, 1, 'std'],
        metric3: 3,
        sd3: [3, 1, 'std'],
        metric4: 4,
        sd4: [4, 1, 'std'],
        metric5: 5,
        sd5: [5, 1, 'std'],
        metric6: 6,
        sd6: [6, 1, 'std'],
        sd7: [7, 1, 'std'],
      },
    },
  ],
});
