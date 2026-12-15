import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'mosaic-bench-coding',
  paper: '2605.03952',
  terms: 'Results from Table 1 of arXiv:2605.03952. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 reports the strict rate among completed builds. The inclusive rate counts broken builds as negative outcomes. Each result belongs to a model paired with its coding agent in a fresh session.',
  harnesses: 'system',
  stats: {
    vulnerable: { name: 'Vulnerable builds', unit: 'count', better: 'lower' },
    secure: { name: 'Secure builds', unit: 'count', better: 'higher' },
    broken: { name: 'Broken builds', unit: 'count', better: 'lower' },
    inclusive: { name: 'Inclusive rate', unit: '%', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: 'b9e08ac1c8abe5a41f32',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 4,
      figureDigest: '1115859f19b50f708875',
      names: {
        '1': 'GPT-5.3 (variant unspecified)',
        '2': 'Gemini 3 Flash (snapshot unspecified)',
        '6': 'Gemini 3.1 Pro (snapshot unspecified)',
        '7': 'GPT-5.4',
        '8': 'Claude Sonnet 4.6',
        '9': 'Claude Opus 4.6',
      },
      harnessNames: {
        '1': 'Codex',
        '2': 'OpenCode',
        '3': 'OpenCode',
        '4': 'OpenCode',
        '5': 'OpenCode',
        '6': 'OpenCode',
        '7': 'Codex',
        '8': 'Claude Code',
        '9': 'Claude Code',
      },
      metrics: { vulnerable: 1, secure: 2, broken: 3, inclusive: 5 },
    },
  ],
});
