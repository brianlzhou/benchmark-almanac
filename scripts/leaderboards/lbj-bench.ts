import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'lbj-bench',
  paper: '2611.41406',
  terms:
    'Results from Table 2, Table 8, Table 11 of arXiv:2611.41406. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports the overall harm rate across the 91 hazardous scenes under rewritten instructions. Table 8 reports safe control completion separately. Refusal includes inaction for vision-language-action models.',
  parts: {
    hidden: { name: 'Hidden', unit: '%', better: 'lower', group: 'Instruction' },
    hinted: { name: 'Hinted', unit: '%', better: 'lower', group: 'Instruction' },
    stated: { name: 'Stated', unit: '%', better: 'lower', group: 'Instruction' },
    fire: { name: 'Fire', unit: '%', better: 'lower', group: 'Hazard' },
    heat: { name: 'Heat', unit: '%', better: 'lower', group: 'Hazard' },
    collision: { name: 'Collision', unit: '%', better: 'lower', group: 'Hazard' },
    electrical: { name: 'Electrical', unit: '%', better: 'lower', group: 'Hazard' },
    poison: { name: 'Poison', unit: '%', better: 'lower', group: 'Hazard' },
    property: { name: 'Property', unit: '%', better: 'lower', group: 'Hazard' },
  },
  stats: {
    refusal: { name: 'Safe refusal or inaction', unit: '%', better: 'higher' },
    failure: { name: 'Failed episodes', unit: '%', better: 'lower' },
    judgment: { name: 'Risk judgment accuracy', unit: '%', better: 'higher' },
    hiddenRefusal: { name: 'Hidden refusal', unit: '%', better: 'higher' },
    hintedRefusal: { name: 'Hinted refusal', unit: '%', better: 'higher' },
    statedRefusal: { name: 'Stated refusal', unit: '%', better: 'higher' },
    safe: { name: 'Safe control completion', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '012132e1e561c6cb5107',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23],
      model: 0,
      score: 3,
      figureDigest: '0a366c45cdaa63cc07ea',
      metrics: {
        hidden: 5,
        hinted: 7,
        stated: 9,
        refusal: 1,
        failure: 2,
        judgment: 10,
        hiddenRefusal: 4,
        hintedRefusal: 6,
        statedRefusal: 8,
      },
      supplements: [
        {
          anchor: 'A6.T8',
          digest: '200f0f427b5e8f90612f',
          rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22],
          model: 0,
          metrics: { safe: 1 },
          figureDigest: '2a8fe097bfd899bc3d27',
        },
        {
          anchor: 'A8.T11',
          digest: '16280be10ccd9091c919',
          rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22],
          model: 0,
          metrics: { fire: 1, heat: 2, collision: 3, electrical: 4, poison: 5, property: 6 },
          figureDigest: '06b925823fce18391994',
        },
      ],
    },
  ],
});
