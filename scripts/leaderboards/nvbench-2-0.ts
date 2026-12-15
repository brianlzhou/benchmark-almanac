import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'nvbench-2-0',
  paper: '2503.12880',
  terms: 'Results from Table 3 of arXiv:2503.12880. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 compares F1 at three proposed visualizations. Recall, precision and the remaining F1 values describe the same predictions at one, three or five proposals.',
  stats: {
    recallAt1: { name: 'Recall at 1', unit: '%', better: 'higher' },
    recallAt3: { name: 'Recall at 3', unit: '%', better: 'higher' },
    recallAt5: { name: 'Recall at 5', unit: '%', better: 'higher' },
    precisionAt1: { name: 'Precision at 1', unit: '%', better: 'higher' },
    precisionAt3: { name: 'Precision at 3', unit: '%', better: 'higher' },
    precisionAt5: { name: 'Precision at 5', unit: '%', better: 'higher' },
    f1At1: { name: 'F1 at 1', unit: '%', better: 'higher' },
    f1At5: { name: 'F1 at 5', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '988181b27c16cb6b15d8',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 8,
      figureDigest: '39f191d506db5e4fa8ca',
      names: {
        '7': 'GPT-4o-mini',
        '8': 'GPT-4o',
        '9': 'Claude-3.5-Haiku',
        '10': 'Qwen2.5-7B',
        '11': 'Qwen3-235B',
        '13': 'Step-Text2Vis',
      },
      settings: {
        '2': 'Baseline',
        '3': 'Baseline',
        '4': 'Baseline',
        '5': 'Baseline',
        '6': 'Baseline',
        '7': 'Step prompting',
        '8': 'Step prompting',
        '9': 'Step prompting',
        '10': 'Step prompting',
        '11': 'Step prompting',
      },
      metrics: {
        recallAt1: 1,
        recallAt3: 2,
        recallAt5: 3,
        precisionAt1: 4,
        precisionAt3: 5,
        precisionAt5: 6,
        f1At1: 7,
        f1At5: 9,
      },
    },
  ],
});
