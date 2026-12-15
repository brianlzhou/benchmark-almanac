import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'freeaskworld',
  paper: '2511.13524',
  terms: 'Results from Table 2 of arXiv:2511.13524. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 2 gives closed-loop navigation success in FreeAskWorld. The agents run at 1 Hz for up to 100 steps. Oracle success counts a visit near the goal at any time.',
  stats: {
    trajectoryLength: { name: 'Average trajectory length', unit: 'score' },
    spl: { name: 'Success weighted by path length', unit: '%', better: 'higher' },
    navigationError: { name: 'Navigation error', unit: 'score', better: 'lower' },
    oracleSuccess: { name: 'Oracle success rate', unit: '%', better: 'higher' },
    oracleError: { name: 'Oracle navigation error', unit: 'score', better: 'lower' },
    inquiries: { name: 'Direction inquiries per episode', unit: 'count' },
  },
  blocks: [
    {
      anchor: 'Sx6.T2',
      digest: '80039437fd784dc65c7a',
      rows: [3, 4, 5, 6],
      model: 0,
      score: 2,
      figureDigest: '4e0ddd7789e3df3db0a0',
      setting: 'Closed loop, 1 Hz, 100-step limit',
      metrics: { trajectoryLength: 1, spl: 3, navigationError: 4, oracleSuccess: 5, oracleError: 6, inquiries: 7 },
    },
  ],
});
