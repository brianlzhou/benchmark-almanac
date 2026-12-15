import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'magicdata-ramc',
  paper: '2203.16844',
  terms: 'Results from Table 6 of arXiv:2203.16844. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 6 gives test character error rate for Mandarin ASR. The authors train LAS-Conformer on MagicData-RAMC and MAGICDATA-READ.',
  stats: { devCer: { name: 'Development character error rate', unit: '%', better: 'lower' } },
  blocks: [
    {
      anchor: 'S3.T6',
      digest: '74d598e368b6251d4cc0',
      rows: [1],
      model: 0,
      score: 2,
      setting: 'RAMC plus MAGICDATA-READ training',
      metrics: { devCer: 1 },
    },
  ],
});
