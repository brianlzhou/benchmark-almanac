import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'sciex',
  paper: '2406.10421',
  terms: 'Results from Table 3, Table 5, Table 6, Table 8 of arXiv:2406.10421. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 3 reports the mean expert grade across exams as a percentage of the available points. The German scale runs from 1 (best) to 5. Automatic grading and the English text-only subset are supplementary.',
  aliases: {
    'Claude-3-opus-20240229': 'claude-3-opus',
    'gpt-4-vision-preview': 'gpt-4v',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
  },
  parts: {
    enText: { name: 'English text-only grade', unit: '%', better: 'higher', group: 'English text only' },
    enScale: { name: 'English text-only German grade', unit: 'score', better: 'lower', group: 'English text only' },
  },
  stats: {
    scale: { name: 'German grade', unit: 'score', better: 'lower' },
    gptGrade: { name: 'GPT-4V grade', unit: '%', better: 'higher' },
    mixCorr: { name: 'Mixtral grading correlation', unit: 'score', better: 'higher' },
    llamaCorr: { name: 'Llama 3 grading correlation', unit: 'score', better: 'higher' },
    gptCorr: { name: 'GPT-4V grading correlation', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '38498a4d5a7b99bb22ea',
      rows: [2, 3, 4, 6, 7, 8, 9],
      model: 0,
      score: 1,
      figureDigest: 'cdb61514c9eb8eca476f',
      names: {
        '2': 'Claude-3-opus-20240229',
        '3': 'gpt-4-vision-preview',
        '4': 'gpt-3.5-turbo-0125',
        '6': 'Mistralai/Mixtral-8x7B-Instruct-v0.1',
        '7': 'Qwen/Qwen-72B',
        '8': 'Mistralai/Mistral-7B-Instruct-v0.2',
        '9': 'Llava-hf/Llava-v1.6-Mistral-7b-hf',
      },
      settings: {
        '2': 'Captioned images',
        '3': 'Captioned images',
        '4': 'Text only',
        '6': 'Text only, 5-bit',
        '7': 'Text only, 2-bit',
        '8': 'Text only',
        '9': 'Concatenated images',
      },
      weightRows: { '2': false, '3': false, '4': false, '6': true, '7': true, '8': true, '9': true },
      parameterCounts: { '7': 72, '8': 7, '9': 7 },
      metrics: { scale: 2 },
      supplements: [
        {
          anchor: 'S4.T5',
          digest: '8e5b299c04f3cf64aaae',
          rows: [3, 4, 7, 6, 5, 8, 9],
          model: 2,
          metrics: { gptGrade: 3 },
          figureDigest: 'a3d9da49ddbbf9bc5885',
        },
        {
          anchor: 'S4.T6',
          digest: '7f8b03ca0e403e3c635d',
          rows: [2, 3, 6, 4, 5, 7, 8],
          model: 0,
          metrics: { mixCorr: 1, llamaCorr: 2, gptCorr: 3 },
          figureDigest: 'bf294c4ef2ac7e9f1039',
        },
        {
          anchor: 'A6.T8',
          digest: '5a75d1b5f78f2a3a27f7',
          rows: [3, 2, 4, 6, 7, 8, 9],
          model: 0,
          metrics: { enText: 1, enScale: 2 },
          figureDigest: '949b08627df603d75f62',
        },
      ],
    },
  ],
});
