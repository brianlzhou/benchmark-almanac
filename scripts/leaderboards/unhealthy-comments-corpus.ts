import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'unhealthy-comments-corpus',
  paper: '2010.07410',
  terms: 'Results from Table 3 of arXiv:2010.07410. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 3 reports ROC AUC for the overall Unhealthy label. The authors average five evaluations and report six attribute AUCs separately.',
  parts: {
    attribute1: { name: 'Antagonistic', unit: 'score', better: 'higher', group: 'Attribute' },
    attribute2: { name: 'Condescending', unit: 'score', better: 'higher', group: 'Attribute' },
    attribute3: { name: 'Dismissive', unit: 'score', better: 'higher', group: 'Attribute' },
    attribute4: { name: 'Generalisation', unit: 'score', better: 'higher', group: 'Attribute' },
    attribute5: { name: 'Hostile', unit: 'score', better: 'higher', group: 'Attribute' },
    attribute6: { name: 'Sarcastic', unit: 'score', better: 'higher', group: 'Attribute' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '231e9cb577e513089a55',
      rows: [2],
      model: 0,
      score: 7,
      transpose: true,
      names: { '2': 'BERT (Unhealthy Comments fine-tune)' },
      trialCount: 5,
      metrics: { attribute1: 1, attribute2: 2, attribute3: 3, attribute4: 4, attribute5: 5, attribute6: 6 },
    },
  ],
});
