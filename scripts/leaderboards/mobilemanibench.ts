import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'mobilemanibench',
  paper: '2602.05233',
  terms: 'Results from Table 3 of arXiv:2602.05233. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline: 'Table 3 gives mean success across five skills, separately for each policy and robot.',
  parts: {
    open: { name: 'Open' },
    close: { name: 'Close' },
    pull: { name: 'Pull' },
    push: { name: 'Push' },
    pick: { name: 'Pick' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '4f6f967b2c1f2957559f',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 7,
      figureDigest: '28467ce991607d8beb8d',
      transpose: true,
      names: { '1': 'MobileManiRL', '2': 'MobileManiRL', '3': 'MobileManiVLA', '4': 'MobileManiVLA' },
      setting: 1,
      metrics: { open: 2, close: 3, pull: 4, push: 5, pick: 6 },
    },
  ],
});
