import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'llava-interleave-bench',
  paper: '2407.07895',
  terms: 'Results from Table 1 of arXiv:2407.07895. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 reports the average over the nine in-domain tasks of LLaVA-Interleave Bench. The out-of-domain average covers five other benchmarks.',
  parts: {
    spotTheDifference: { name: 'Spot the difference', unit: '%', better: 'higher', group: 'In-domain task' },
    imageEdit: { name: 'Image edit instruction', unit: '%', better: 'higher', group: 'In-domain task' },
    visualStory: { name: 'Visual story telling', unit: '%', better: 'higher', group: 'In-domain task' },
    textRichVqa: { name: 'Text-rich visual question answering', unit: '%', better: 'higher', group: 'In-domain task' },
    multiImageVqa: { name: 'Multi-image visual question answering', unit: '%', better: 'higher', group: 'In-domain task' },
    puzzle: { name: 'Puzzle', unit: '%', better: 'higher', group: 'In-domain task' },
    qBench: { name: 'Q-Bench', unit: '%', better: 'higher', group: 'In-domain task' },
    nlvr2: { name: 'NLVR2', unit: '%', better: 'higher', group: 'In-domain task' },
  },
  stats: { outOfDomain: { name: 'Average over five out-of-domain benchmarks', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'S3.T1',
      digest: 'f6829661eb56bee27ff8',
      rows: [2, 3, 4, 5, 7, 8, 9],
      model: 0,
      score: 1,
      figureDigest: 'a25c5c512693e56c6490',
      names: { '7': 'LLaVA-NeXT-Interleave 0.5B', '8': 'LLaVA-NeXT-Interleave 7B', '9': 'LLaVA-NeXT-Interleave 14B' },
      metrics: {
        spotTheDifference: 2,
        imageEdit: 3,
        visualStory: 4,
        textRichVqa: 5,
        multiImageVqa: 6,
        puzzle: 7,
        qBench: 8,
        nlvr2: 9,
        outOfDomain: 10,
      },
    },
  ],
});
