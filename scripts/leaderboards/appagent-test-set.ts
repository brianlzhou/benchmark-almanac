import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'appagent-test-set',
  paper: '2312.13771',
  terms: 'Results from Table 1 of arXiv:2312.13771. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 reports success within ten steps across 45 tasks in nine Android apps. The paper reports average steps for successful tasks. Lightroom has a separate evaluation.',
  stats: {
    reward: { name: 'Reward', unit: 'score', better: 'higher' },
    steps: { name: 'Mean steps on successful tasks', unit: 'count', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S3.T1',
      digest: 'fe61a073edbbd93bcac4',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 3,
      names: { '1': 'GPT-4 (AppAgent multimodal baseline)', '2': 'GPT-4 (AppAgent multimodal baseline)' },
      settings: {
        '1': 'No document, raw actions',
        '2': 'No document, AppAgent actions',
        '3': 'Autonomous exploration, AppAgent actions',
        '4': 'Human demonstrations, AppAgent actions',
      },
      metrics: { reward: 4, steps: 5 },
    },
  ],
});
