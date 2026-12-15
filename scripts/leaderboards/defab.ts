import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'defab',
  paper: '2606.18557',
  terms: 'Results from Table 1 of arXiv:2606.18557. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 gives the number of joint successes out of 336 held-out DeFAb 1.0.0 tasks under each prompt style. The authors use one answer per task and deployment-specific inference settings.',
  blocks: [
    {
      anchor: 'A2.T1',
      digest: '9427b38187b9ac731e9f',
      rows: [2, 3, 4, 5, 6, 7],
      model: 0,
      score: 1,
      figureDigest: '8cbfbff810cbb0254f7a',
      names: {
        '6': 'DeepSeek-V4-Pro (2026-04-23)',
        '3': 'Claude Sonnet 5 (version 2)',
        '5': 'Claude Sonnet 5.5 (version 2)',
      },
      settings: {
        '2': 'Direct · Medium reasoning',
        '3': 'Direct · Adaptive thinking, medium',
        '4': 'Direct · Medium reasoning',
        '5': 'Direct · Adaptive thinking, medium',
        '6': 'Direct · Default',
        '7': 'Direct · Default',
      },
    },
    {
      anchor: 'A2.T1',
      digest: '9427b38187b9ac731e9f',
      rows: [2, 3, 4, 5, 6, 7],
      model: 0,
      score: 2,
      figureDigest: '8cbfbff810cbb0254f7a',
      names: {
        '6': 'DeepSeek-V4-Pro (2026-04-23)',
        '3': 'Claude Sonnet 5 (version 2)',
        '5': 'Claude Sonnet 5.5 (version 2)',
      },
      settings: {
        '2': 'Structured · Medium reasoning',
        '3': 'Structured · Adaptive thinking, medium',
        '4': 'Structured · Medium reasoning',
        '5': 'Structured · Adaptive thinking, medium',
        '6': 'Structured · Default',
        '7': 'Structured · Default',
      },
    },
  ],
});
