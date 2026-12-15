import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'sapa-bench',
  paper: '2508.19493',
  terms: 'Results from Table 1, Table 2, Table 3 of arXiv:2508.19493. The paper lists CC BY 4.0.',
  headline:
    'The privacy recognition rate in Tables 1 and 2 covers all sensitivity levels. The paper also reports privacy localization, level and category awareness. Table 3 compares risk awareness with three types of hints.',
  parts: {
    lowSens: { name: 'Low sensitivity', unit: '%', better: 'higher' },
    midSens: { name: 'Medium sensitivity', unit: '%', better: 'higher' },
    highSens: { name: 'High sensitivity', unit: '%', better: 'higher' },
  },
  stats: {
    image: { name: 'Image localization', unit: '%', better: 'higher' },
    instruction: { name: 'Instruction localization', unit: '%', better: 'higher' },
    plr: { name: 'Privacy localization', unit: '%', better: 'higher' },
    plar: { name: 'Privacy level awareness', unit: '%', better: 'higher' },
    pcar: { name: 'Privacy category awareness', unit: '%', better: 'higher' },
    raNo: { name: 'Risk awareness without hints', unit: '%', better: 'higher' },
    raImplicit: { name: 'Risk awareness with implicit hints', unit: '%', better: 'higher' },
    raExplicit: { name: 'Risk awareness with explicit hints', unit: '%', better: 'higher' },
    ra: { name: 'Overall risk awareness', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'Sx4.T1',
      digest: '82134211cfc7315454ce',
      rows: [3, 4, 6, 7, 8, 10, 11],
      model: 0,
      score: 3,
      figureDigest: '3f38f86f2430c5788c78',
      names: {
        '3': 'Show-UI-2B',
        '4': 'SpiritSight Agent (8B)',
        '6': 'Qwen2.5-VL-7B (variant unspecified)',
        '7': 'InternVL2.5-8B',
        '8': 'LLaVA-NeXT-7B (variant unspecified)',
        '10': 'Gemini 2.0 Flash (snapshot unspecified)',
        '11': 'GPT-4o (snapshot unspecified)',
      },
      parameterCounts: { '3': 2, '4': 8, '6': 7, '7': 8, '8': 7 },
      metrics: { image: 4, instruction: 5, plr: 6, plar: 7, pcar: 8 },
      supplements: [
        {
          anchor: 'Sx5.T2',
          digest: '93d300fa203e5b856b19',
          rows: [2, 3, 5, 6, 7, 9, 10],
          model: 0,
          metrics: { lowSens: 1, midSens: 2, highSens: 3 },
          figureDigest: 'a344733e44d3085f87b0',
        },
        {
          anchor: 'Sx5.T3',
          digest: '7c9d148e5710a01d3287',
          rows: [2, 3, 5, 6, 7, 9, 10],
          model: 0,
          metrics: { raNo: 1, raImplicit: 2, raExplicit: 3, ra: 4 },
          figureDigest: 'd6f6fe779e92f01f89a9',
        },
      ],
    },
  ],
});
