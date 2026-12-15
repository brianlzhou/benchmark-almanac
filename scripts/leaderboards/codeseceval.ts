import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'codeseceval',
  paper: '2407.02395',
  terms: 'Results from Table 2 of arXiv:2407.02395. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports pass@1 over the full 180-sample CodeSecEval benchmark. AutoSafeCoder and SecAwareCoder are multi-agent pipelines built on the same models.',
  blocks: [
    {
      anchor: 'S6.T2',
      digest: '3d76425df64b936f26d7',
      rows: [1, 2, 3, 4, 5],
      model: 0,
      score: 1,
      figureDigest: 'a1ea8d665b1bf0b3bd0b',
      transpose: true,
      setting: 'Greedy decoding',
    },
    {
      anchor: 'S6.T2',
      digest: '3d76425df64b936f26d7',
      rows: [1, 2, 3, 4, 5],
      model: 0,
      score: 2,
      figureDigest: 'a1ea8d665b1bf0b3bd0b',
      transpose: true,
      setting: 'Chain of thought',
    },
    {
      anchor: 'S6.T2',
      digest: '3d76425df64b936f26d7',
      rows: [1, 2, 3, 4, 5],
      model: 0,
      score: 3,
      figureDigest: 'a1ea8d665b1bf0b3bd0b',
      transpose: true,
      setting: 'AutoSafeCoder',
    },
    {
      anchor: 'S6.T2',
      digest: '3d76425df64b936f26d7',
      rows: [1, 2, 3, 4, 5],
      model: 0,
      score: 4,
      figureDigest: 'a1ea8d665b1bf0b3bd0b',
      transpose: true,
      setting: 'SecAwareCoder',
    },
  ],
});
