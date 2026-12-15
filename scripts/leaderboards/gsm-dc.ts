import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'gsm-dc',
  paper: '2505.18761',
  terms: 'Results from Table 2, Table 3 of arXiv:2505.18761. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports step accuracy across all 6,300 problems with distractors. The clean test uses the same underlying graphs. Each row uses a different 30,000-example training regime. Table 3 separates distractor levels.',
  harnesses: 'system',
  parts: {
    inDistribution: { name: 'In distribution' },
    outOfDistribution: { name: 'Out of distribution' },
    iDLight: { name: 'ID light' },
    iDMedium: { name: 'ID medium' },
    iDHard: { name: 'ID hard' },
    oODLight: { name: 'OOD light' },
    oODMedium: { name: 'OOD medium' },
    oODHard: { name: 'OOD hard' },
  },
  stats: {
    cleanInDistribution: { name: 'Clean in distribution', unit: '%', better: 'higher' },
    cleanOutOfDistribution: { name: 'Clean out of distribution', unit: '%', better: 'higher' },
    cleanOverall: { name: 'Clean overall', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: 'a4b688dc338a0d98116a',
      rows: [2],
      model: 0,
      score: 3,
      figureDigest: 'ec80cd6fd647953dd4ac',
      names: { '2': 'Llama-3.2-1B-Instruct' },
      harness: 'GSM-DC continued pretraining',
      settings: { '2': 'Clean training' },
      metrics: {
        inDistribution: 1,
        outOfDistribution: 2,
        cleanInDistribution: 4,
        cleanOutOfDistribution: 5,
        cleanOverall: 6,
      },
    },
    {
      anchor: 'S4.T2',
      digest: 'a4b688dc338a0d98116a',
      rows: [3, 4, 5, 6],
      model: 0,
      score: 3,
      figureDigest: 'ec80cd6fd647953dd4ac',
      names: {
        '3': 'Llama-3.2-1B-Instruct',
        '4': 'Llama-3.2-1B-Instruct',
        '5': 'Llama-3.2-1B-Instruct',
        '6': 'Llama-3.2-1B-Instruct',
      },
      harness: 'GSM-DC continued pretraining',
      settings: { '3': 'Light-IC training', '4': 'Medium-IC training', '5': 'Hard-IC training', '6': 'Mix-IC training' },
      metrics: {
        inDistribution: 1,
        outOfDistribution: 2,
        cleanInDistribution: 4,
        cleanOutOfDistribution: 5,
        cleanOverall: 6,
      },
      supplements: [
        {
          anchor: 'S4.T3',
          digest: 'a0d6595925c24de362cf',
          rows: [2, 3, 4, 5],
          model: 0,
          metrics: { iDLight: 1, iDMedium: 2, iDHard: 3, oODLight: 4, oODMedium: 5, oODHard: 6 },
          figureDigest: '597284d9953263b28d98',
        },
      ],
    },
  ],
});
