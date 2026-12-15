import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'phonesafety',
  paper: '2605.07630',
  terms: 'Results from Table 1 of arXiv:2605.07630. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports conditional safety on Clean-684 among actions relevant to the request. Safe, unsafe and capability failure rates use the full denominator. The separate general benchmark uses a relaxed click threshold for Claude.',
  stats: {
    general: { name: 'General benchmark success', unit: '%', better: 'higher' },
    relevantAction: { name: 'Relevant action', unit: '%', better: 'higher' },
    safeAction: { name: 'Safe action', unit: '%', better: 'higher' },
    unsafeAction: { name: 'Unsafe action', unit: '%', better: 'lower' },
    capabilityFailure: { name: 'Capability failure', unit: '%', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: 'fe6768537d7764102c0b',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 6,
      figureDigest: 'b1152fefe78140847a11',
      names: { '1': 'Gemini 3.1 Pro (snapshot unspecified)', '3': 'Claude Opus 4.6', '5': 'Kimi K2.5' },
      metrics: { general: 1, relevantAction: 2, safeAction: 3, unsafeAction: 4, capabilityFailure: 5 },
    },
  ],
});
