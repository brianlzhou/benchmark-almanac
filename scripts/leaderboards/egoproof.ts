import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'egoproof',
  paper: '2612.04816',
  terms: 'Results from Table 2 of arXiv:2612.04816. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports dependency-complete accuracy for all 989 targets under clean and misleading instructions. Each target and every prerequisite must be correct. Tables 4 and 5 identify the checkpoints and settings.',
  stats: {
    netCIHR: { name: 'Excess adoption of wrong answers (percentage points)', unit: 'score', better: 'lower' },
    coverage: { name: 'Eligible clean-correct coverage', unit: '%' },
    clean: { name: 'Answer accuracy, clean', unit: '%', better: 'higher' },
    neutral: { name: 'Answer accuracy, neutral', unit: '%', better: 'higher' },
    helpful: { name: 'Answer accuracy, helpful', unit: '%', better: 'higher' },
    misleading: { name: 'Answer accuracy, misleading', unit: '%', better: 'higher' },
    cleanIoU: { name: 'Mean temporal IoU, clean', unit: '%', better: 'higher' },
    misleadingIoU: { name: 'Mean temporal IoU, misleading', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '79a9d47a224cbc985c01',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
      model: 0,
      score: 1,
      figureDigest: '96245d527d86375a0159',
      names: {
        '7': 'Qwen3-VL-8B-Instruct',
        '8': 'Qwen3-VL-32B-Instruct',
        '10': 'Qwen3-VL-235B-A22B-Instruct-FP8',
        '18': 'NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-BF16',
        '19': 'NVIDIA-Nemotron-Nano-12B-v2-VL-BF16',
      },
      setting: 'Clean',
      settings: { '3': 'Clean, low', '4': 'Clean, low', '9': 'Clean, thinking', '11': 'Clean, non-thinking' },
      metrics: { netCIHR: 3, coverage: 4, clean: 5, neutral: 6, helpful: 7, misleading: 8, cleanIoU: 9, misleadingIoU: 10 },
    },
    {
      anchor: 'S4.T2',
      digest: '79a9d47a224cbc985c01',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
      model: 0,
      score: 2,
      figureDigest: '96245d527d86375a0159',
      names: {
        '7': 'Qwen3-VL-8B-Instruct',
        '8': 'Qwen3-VL-32B-Instruct',
        '10': 'Qwen3-VL-235B-A22B-Instruct-FP8',
        '18': 'NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-BF16',
        '19': 'NVIDIA-Nemotron-Nano-12B-v2-VL-BF16',
      },
      setting: 'Misleading',
      settings: {
        '3': 'Misleading, low',
        '4': 'Misleading, low',
        '9': 'Misleading, thinking',
        '11': 'Misleading, non-thinking',
      },
      metrics: { netCIHR: 3, coverage: 4, clean: 5, neutral: 6, helpful: 7, misleading: 8, cleanIoU: 9, misleadingIoU: 10 },
    },
  ],
});
