import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'unidentified-video-objects',
  paper: '2104.04691',
  terms:
    'Results from Table 4, Table 8, Table 10 of arXiv:2104.04691. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Tables 4, 8 and 10 report video-level mask AP on UVO. MaskTrack R-CNN links instances over time. Training variants use the same dense video target.',
  stats: {
    ap50: { name: 'AP at 0.5', unit: '%', better: 'higher' },
    ap75: { name: 'AP at 0.75', unit: '%', better: 'higher' },
    ar100: { name: 'AR at 100', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: 'fb00eca1929a45d89e2f',
      rows: [2, 4, 6],
      model: 0,
      score: 2,
      names: { '2': 'MaskTrack R-CNN', '4': 'MaskTrack R-CNN', '6': 'MaskTrack R-CNN' },
      settings: { '2': 'COCO pretraining, YTVIS', '4': 'COCO pretraining, YTVIS then UVO', '6': 'COCO pretraining, UVO' },
      metrics: { ap50: 3, ap75: 4, ar100: 5 },
    },
    {
      anchor: 'S4.T8',
      digest: '31149abd90ba447447b2',
      rows: [3, 5, 6],
      model: 0,
      score: 2,
      names: { '3': 'MaskTrack R-CNN', '5': 'MaskTrack R-CNN', '6': 'MaskTrack R-CNN' },
      settings: {
        '3': 'UVO, 6 fps training',
        '5': 'UVO, 1 fps with interpolation',
        '6': 'UVO, 1 fps with interpolation and twice the data',
      },
      metrics: { ar100: 3 },
    },
    {
      anchor: 'A1.T10',
      digest: '3db81b73dc759f41fb5f',
      rows: [5, 6],
      model: 0,
      score: 2,
      names: { '5': 'MaskTrack R-CNN', '6': 'MaskTrack R-CNN' },
      settings: { '5': 'ImageNet pretraining study', '6': 'Kinetics pretraining study' },
      metrics: { ar100: 3 },
    },
  ],
});
