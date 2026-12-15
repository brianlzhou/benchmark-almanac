import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'chestagentbench',
  paper: '2502.02673',
  terms: 'Results from Table 1 of arXiv:2502.02673. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports overall accuracy across seven categories of chest X-ray questions. The MedRAX system uses GPT-4o as its reasoning model.',
  harnesses: 'system',
  parts: {
    detection: { name: 'Detection', unit: '%', better: 'higher' },
    classification: { name: 'Classification', unit: '%', better: 'higher' },
    localization: { name: 'Localization', unit: '%', better: 'higher' },
    comparison: { name: 'Comparison', unit: '%', better: 'higher' },
    relationship: { name: 'Relationship', unit: '%', better: 'higher' },
    diagnosis: { name: 'Diagnosis', unit: '%', better: 'higher' },
    characterization: { name: 'Characterization', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: '18264f709bc51b6ec6fc',
      rows: [1, 2, 3, 4, 5],
      model: 0,
      score: 8,
      figureDigest: 'f2a47c8f872b19d480e6',
      transpose: true,
      names: {
        '1': 'LLaVA-Med',
        '2': 'CheXagent',
        '3': 'Llama-3.2-90B-Vision',
        '4': 'GPT-4o (snapshot unspecified)',
        '5': 'GPT-4o (snapshot unspecified)',
      },
      harnessNames: { '5': 'MedRAX' },
      metrics: {
        detection: 1,
        classification: 2,
        localization: 3,
        comparison: 4,
        relationship: 5,
        diagnosis: 6,
        characterization: 7,
      },
    },
  ],
});
