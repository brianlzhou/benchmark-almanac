import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'epic-kitchens-100-unsupervised-domain-adaptation',
  paper: '2006.13256',
  terms: 'Results from Table 9 of arXiv:2006.13256. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 9 gives TA3N top-1 action accuracy on the unlabeled target domain, by input modality. The multimodal variant combines RGB, flow and audio.',
  stats: {
    verb1: { name: 'Verb top-1', unit: '%', better: 'higher' },
    noun1: { name: 'Noun top-1', unit: '%', better: 'higher' },
    verb5: { name: 'Verb top-5', unit: '%', better: 'higher' },
    noun5: { name: 'Noun top-5', unit: '%', better: 'higher' },
    action5: { name: 'Action top-5', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T9',
      digest: 'e6215ab30d6cb88b09cf',
      rows: [3, 7, 11, 15],
      model: 1,
      score: 4,
      names: { '15': 'TA3N (multimodal adaptation)' },
      settings: { '3': 'RGB', '7': 'Flow', '11': 'Audio', '15': 'RGB + Flow + Audio' },
      metrics: { verb1: 2, noun1: 3, verb5: 5, noun5: 6, action5: 7 },
    },
  ],
});
