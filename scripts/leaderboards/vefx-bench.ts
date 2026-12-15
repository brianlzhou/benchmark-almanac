import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'vefx-bench',
  paper: '2604.16272',
  terms: 'Results from Table 7 of arXiv:2604.16272. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 7 reports mean sample-level GeoAgg with twice the weight on instruction following. The arithmetic mean and the three dimension scores use coverage adjustment. Runway Gen-4.5 and Seedance 2.0 have incomplete coverage.',
  stats: {
    adjustedMean: { name: 'Adjusted mean', unit: 'score', better: 'higher' },
    instructionFollowing: { name: 'Instruction following', unit: 'score', better: 'higher' },
    renderingQuality: { name: 'Rendering quality', unit: 'score', better: 'higher' },
    editExclusivity: { name: 'Edit exclusivity', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S6.T7',
      digest: '654a68174c5e67a8bdf4',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 11, 12],
      model: 0,
      score: 1,
      figureDigest: '01325f4fbcdab1850baa',
      names: {
        '4': 'Runway Gen-4.5',
        '5': 'Seedance 2.0',
        '6': 'Grok Imagine (variant unspecified)',
        '8': 'Wan 2.6 (variant unspecified)',
      },
      settings: { '4': 'Incomplete coverage', '5': 'Incomplete coverage' },
      weightRows: { '11': true, '12': true },
      metrics: { adjustedMean: 2, instructionFollowing: 3, renderingQuality: 4, editExclusivity: 5 },
    },
  ],
});
