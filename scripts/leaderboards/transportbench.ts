import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'transportbench',
  paper: '2408.08302',
  terms: 'Results from Table 2, Table 3 of arXiv:2408.08302. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports accuracy over all 140 TransportBench problems, graded by the authors. Table 3 splits the same runs by course and by question format.',
  parts: {
    topicFacts: { name: 'Facts', unit: '%', better: 'higher', group: 'Topic' },
    topicTransportationEconomics: { name: 'Transportation economics', unit: '%', better: 'higher', group: 'Topic' },
    topicDriverCharacteristics: { name: 'Driver characteristics', unit: '%', better: 'higher', group: 'Topic' },
    topicVehicleMotion: { name: 'Vehicle motion', unit: '%', better: 'higher', group: 'Topic' },
    topicGeometryDesign: { name: 'Geometry design', unit: '%', better: 'higher', group: 'Topic' },
    topicTrafficFlowControl: { name: 'Traffic flow/control', unit: '%', better: 'higher', group: 'Topic' },
    topicTransportationPlanning: { name: 'Transportation planning', unit: '%', better: 'higher', group: 'Topic' },
    topicUtilityAndModalSplit: { name: 'Utility and modal split', unit: '%', better: 'higher', group: 'Topic' },
    topicTransportationNetworks: { name: 'Transportation networks', unit: '%', better: 'higher', group: 'Topic' },
    topicTransitSystems: { name: 'Transit systems', unit: '%', better: 'higher', group: 'Topic' },
  },
  stats: {
    cee310: { name: 'CEE 310 accuracy', unit: '%', better: 'higher' },
    cee418: { name: 'CEE 418 accuracy', unit: '%', better: 'higher' },
    trueFalse: { name: 'True or false accuracy', unit: '%', better: 'higher' },
    generalQa: { name: 'General question accuracy', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '83b93997e94436bfb9f7',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: [11, 1, 'ratio'],
      figureDigest: 'e66d7278f167f8e157eb',
      transpose: true,
      metrics: {
        topicFacts: [1, 1, 'ratio'],
        topicTransportationEconomics: [2, 1, 'ratio'],
        topicDriverCharacteristics: [3, 1, 'ratio'],
        topicVehicleMotion: [4, 1, 'ratio'],
        topicGeometryDesign: [5, 1, 'ratio'],
        topicTrafficFlowControl: [6, 1, 'ratio'],
        topicTransportationPlanning: [7, 1, 'ratio'],
        topicUtilityAndModalSplit: [8, 1, 'ratio'],
        topicTransportationNetworks: [9, 1, 'ratio'],
        topicTransitSystems: [10, 1, 'ratio'],
      },
      supplements: [
        {
          anchor: 'S3.T3',
          digest: '65fb618ff384745be65e',
          rows: [1, 2, 3, 4, 5, 6, 7],
          model: 0,
          metrics: {
            cee310: [1, 1, 'ratio'],
            cee418: [2, 1, 'ratio'],
            trueFalse: [3, 1, 'ratio'],
            generalQa: [4, 1, 'ratio'],
          },
          figureDigest: '65048d9e5afc60a0f111',
        },
      ],
    },
  ],
});
