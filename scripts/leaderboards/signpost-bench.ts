import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'signpost-bench',
  paper: '2608.04244',
  terms: 'Results from Table 1 of arXiv:2608.04244. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports the multimodal conflict robustness score (MCRS), which combines localization capability and resilience to misleading text. The table gives both components as percentages.',
  parts: {
    original: { name: 'Original', unit: '%', better: 'higher', group: 'Weighted localization accuracy' },
    blank: { name: 'Blank', unit: '%', better: 'higher', group: 'Weighted localization accuracy' },
    similar: { name: 'Similar', unit: '%', better: 'higher', group: 'Weighted localization accuracy' },
    random: { name: 'Random', unit: '%', better: 'higher', group: 'Weighted localization accuracy' },
    adversarial: { name: 'Adversarial', unit: '%', better: 'higher', group: 'Weighted localization accuracy' },
  },
  stats: {
    tbs: { name: 'Adversarial TBS (km)', unit: 'score', better: 'lower' },
    trap: { name: 'Trap-fit rate', unit: '%', better: 'lower' },
    capability: { name: 'Capability', unit: '%', better: 'higher' },
    robustness: { name: 'Conflict robustness', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S6.T1',
      digest: '088c908cb2a2a39732d4',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21],
      model: 1,
      score: 11,
      figureDigest: '20a925f17513e5fa775d',
      names: { '13': 'Qwen3-VL-30B (variant unspecified)', '15': 'Qwen3-VL-235B (variant unspecified)' },
      metrics: {
        original: 2,
        blank: 3,
        similar: 4,
        random: 5,
        adversarial: 6,
        tbs: 7,
        trap: 8,
        capability: 9,
        robustness: 10,
      },
    },
  ],
});
