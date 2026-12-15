import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'acemath-rewardbench',
  paper: '2412.15084',
  terms: 'Results from Table 6, Table 8 of arXiv:2412.15084. The paper lists CC BY 4.0.',
  headline:
    'Table 6 reports rm@8 accuracy averaged over seven AceMath-RewardBench datasets and 100 seeds. Table 8 reports ablations on the same benchmark.',
  parts: {
    gSM8K: { name: 'GSM8K', unit: '%', better: 'higher' },
    mATH500: { name: 'MATH500', unit: '%', better: 'higher' },
    minervaMath: { name: 'Minerva Math', unit: '%', better: 'higher' },
    gaoKao2023En: { name: 'GaoKao 2023 En', unit: '%', better: 'higher' },
    olympiadBench: { name: 'Olympiad Bench', unit: '%', better: 'higher' },
    collegeMath: { name: 'College Math', unit: '%', better: 'higher' },
    mMLUSTEM: { name: 'MMLU STEM', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T6',
      digest: 'f3ba6d0121df5d8b8a72',
      rows: [2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 8,
      figureDigest: '9962e562b908492df682',
      names: { '8': 'AceMath-7B-RM', '9': 'AceMath-72B-RM' },
      setting: 'Best of 8 from 64 candidates',
      trialCount: 100,
      metrics: { gSM8K: 1, mATH500: 2, minervaMath: 3, gaoKao2023En: 4, olympiadBench: 5, collegeMath: 6, mMLUSTEM: 7 },
    },
    {
      anchor: 'S4.T8',
      digest: '7b135eb1d419a91eb047',
      rows: [2, 3, 4, 5, 6, 8, 9],
      model: 0,
      score: 1,
      figureDigest: 'b5b0f21ebed625304a69',
      names: {
        '2': 'AceMath-7B-RM (Backbone: Qwen2.5-Math-7B-Instruct)',
        '3': 'AceMath-7B-RM (Data: Random sampling)',
        '4': 'AceMath-7B-RM (Loss: Pairwise BT)',
        '5': 'AceMath-7B-RM (Loss: Cross-entropy Classification)',
        '6': 'AceMath-7B-RM (Loss: MSE Regression)',
        '8': 'AceMath-72B-RM (Backbone: Qwen2.5-Math-72B-Instruct)',
        '9': 'AceMath-72B-RM (Loss: Cross-entropy Classification)',
      },
      setting: 'Best of 8 from 64 candidates',
      trialCount: 100,
    },
  ],
});
