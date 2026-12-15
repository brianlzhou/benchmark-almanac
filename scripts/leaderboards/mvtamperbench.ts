import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'mvtamperbench',
  paper: '2412.19794',
  terms: 'Results from Table 7, Table 5 of arXiv:2412.19794. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 7 gives overall macro F1 across the five tampering types as a percentage. Table 5 reports alternate prompt settings.',
  aliases: {
    llava_video_qwen2_7b: 'llava-video-7b-qwen2',
    llava_video_qwen2_72b: 'llava-video-72b-qwen2',
    'Video-LLaVA-7B-HF': 'video-llava-7b',
  },
  parts: {
    drop: { name: 'Drop', unit: '%', better: 'higher', group: 'Tampering type' },
    mask: { name: 'Mask', unit: '%', better: 'higher', group: 'Tampering type' },
    repeat: { name: 'Repeat', unit: '%', better: 'higher', group: 'Tampering type' },
    rotate: { name: 'Rotate', unit: '%', better: 'higher', group: 'Tampering type' },
    substitute: { name: 'Substitute', unit: '%', better: 'higher', group: 'Tampering type' },
  },
  blocks: [
    {
      anchor: 'A1.T7',
      digest: '62b4ecf04ab4bb02f6ff',
      rows: [
        2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32,
        33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46,
      ],
      model: 0,
      score: [7, 100],
      figureDigest: '4366b925f2fad53c8d10',
      setting: 'Structured',
      params: 1,
      metrics: { drop: [2, 100], mask: [3, 100], repeat: [4, 100], rotate: [5, 100], substitute: [6, 100] },
    },
    {
      anchor: 'A1.T5',
      digest: '0fe724e881575b16261d',
      rows: [2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18, 20, 21],
      model: 1,
      score: [3, 100],
      figureDigest: '26c580841e95873058ac',
      names: {
        '2': 'Qwen2VL-7B (variant unspecified)',
        '3': 'Qwen2VL-7B (variant unspecified)',
        '5': 'LLaVaVideo-7B',
        '6': 'LLaVaVideo-7B',
        '8': 'LLaVaOV-72B (variant unspecified)',
        '9': 'LLaVaOV-72B (variant unspecified)',
        '11': 'Aria',
        '12': 'Aria',
        '14': 'Qwen2VL-72B (variant unspecified)',
        '15': 'Qwen2VL-72B (variant unspecified)',
        '17': 'Phi3.5Vision',
        '18': 'Phi3.5Vision',
        '20': 'VILA1.5-40B',
        '21': 'VILA1.5-40B',
      },
      setting: 2,
    },
  ],
});
