import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'viplan',
  paper: '2505.13180',
  terms: 'Results from Table 1 of arXiv:2505.13180. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports combined success on ViPlan-BW and ViPlan-HH. Each method score averages over the selected vision-language models. Parentheses show the standard error of that mean. The paper’s proportions appear as percentages here.',
  parts: { viPlanBW: { name: 'ViPlan-BW' }, viPlanHH: { name: 'ViPlan-HH' } },
  stats: {
    viPlanBWStandardError: { name: 'ViPlan-BW standard error', unit: '%' },
    viPlanHHStandardError: { name: 'ViPlan-HH standard error', unit: '%' },
    combinedStandardError: { name: 'Combined standard error', unit: '%' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: 'b59f2de4d9b955b61040',
      rows: [1, 2, 3, 4, 6, 7, 8, 9],
      model: 0,
      score: [3, 100],
      figureDigest: 'd8d5834f643198bd4415',
      names: {
        '1': 'ViPlan Plan (model mean)',
        '2': 'ViPlan Plan + CoT (model mean)',
        '3': 'ViPlan Action (model mean)',
        '4': 'ViPlan Action + CoT (model mean)',
        '6': 'ViPlan Ground (model mean)',
        '7': 'ViPlan Ground + CoT (model mean)',
        '8': 'ViPlan Ground + Mem (model mean)',
        '9': 'ViPlan Ground + Mem + CoT (model mean)',
      },
      metrics: {
        viPlanBW: [1, 100],
        viPlanHH: [2, 100],
        viPlanBWStandardError: [1, 100, 'parentheses'],
        viPlanHHStandardError: [2, 100, 'parentheses'],
        combinedStandardError: [3, 100, 'parentheses'],
      },
    },
  ],
});
