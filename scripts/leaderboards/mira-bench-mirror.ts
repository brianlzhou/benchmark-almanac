import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'mira-bench-mirror',
  paper: '2610.41651',
  terms: 'Results from Table 1 of arXiv:2610.41651. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 reports accuracy weighted by the number of questions in each subtask. The three level averages use the same weighting within a level.',
  parts: {
    visibilityClassification: {
      name: 'Visibility classification',
      unit: '%',
      better: 'higher',
      group: 'Reflection-aware perception',
    },
    mirrorCorrespondence: {
      name: 'Mirror correspondence',
      unit: '%',
      better: 'higher',
      group: 'Reflection-aware perception',
    },
    reflectionAwarePerception: {
      name: 'Reflection-aware perception',
      unit: '%',
      better: 'higher',
      group: 'Reflection-aware perception',
    },
    mirrorToRealSpatialInference: {
      name: 'Mirror to real spatial inference',
      unit: '%',
      better: 'higher',
      group: 'Spatial reasoning',
    },
    counting: { name: 'Counting', unit: '%', better: 'higher', group: 'Spatial reasoning' },
    mirrorProvidedAttributeCompletion: {
      name: 'Mirror provided attribute completion',
      unit: '%',
      better: 'higher',
      group: 'Spatial reasoning',
    },
    spatialReasoning: { name: 'Spatial reasoning', unit: '%', better: 'higher', group: 'Spatial reasoning' },
    reachability: { name: 'Reachability', unit: '%', better: 'higher', group: 'Scene-level decision-making' },
    nextStepActionSelection: {
      name: 'Next step action selection',
      unit: '%',
      better: 'higher',
      group: 'Scene-level decision-making',
    },
    collisionRisk: { name: 'Collision risk', unit: '%', better: 'higher', group: 'Scene-level decision-making' },
    sceneLevelDecisionMaking: {
      name: 'Scene-level decision-making',
      unit: '%',
      better: 'higher',
      group: 'Scene-level decision-making',
    },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: 'c0b5e6460d1937cab964',
      rows: [7, 8, 9, 10, 12, 13, 14, 15, 16, 17],
      model: 0,
      score: 12,
      figureDigest: '96e78a903cf1b84e5da8',
      weightRows: { '12': true, '13': true, '14': true, '15': true, '16': true, '17': true },
      metrics: {
        visibilityClassification: 1,
        mirrorCorrespondence: 2,
        reflectionAwarePerception: 3,
        mirrorToRealSpatialInference: 4,
        counting: 5,
        mirrorProvidedAttributeCompletion: 6,
        spatialReasoning: 7,
        reachability: 8,
        nextStepActionSelection: 9,
        collisionRisk: 10,
        sceneLevelDecisionMaking: 11,
      },
    },
  ],
});
