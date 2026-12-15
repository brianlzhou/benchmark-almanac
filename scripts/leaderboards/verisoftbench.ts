import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'verisoftbench',
  paper: '2602.18307',
  terms: 'Results from Table 3 of arXiv:2602.18307. The paper lists CC BY 4.0.',
  headline:
    'Table 3 reports Pass@8 on VeriSoftBench-Full with three repair rounds. The authors give curated and full-repository context separately. Rows missing tasks are excluded.',
  blocks: [
    {
      anchor: 'S4.T3',
      digest: 'd7aa5fcb3a8fe360a837',
      rows: [2, 3, 4],
      model: 1,
      score: 2,
      figureDigest: 'ca54272beee235e3eb5a',
      names: { '2': 'Claude Opus 4.5', '3': 'GPT-5.2', '4': 'Gemini 3 Pro (snapshot unspecified)' },
      setting: 'Curated context',
    },
    {
      anchor: 'S4.T3',
      digest: 'd7aa5fcb3a8fe360a837',
      rows: [2, 3, 4],
      model: 1,
      score: 3,
      figureDigest: 'ca54272beee235e3eb5a',
      names: { '2': 'Claude Opus 4.5', '3': 'GPT-5.2', '4': 'Gemini 3 Pro (snapshot unspecified)' },
      setting: 'Full repository context',
    },
  ],
});
