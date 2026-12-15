import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 't2veval-bench',
  paper: '2501.08545',
  terms: 'Results from Table 2, Table 1 of arXiv:2501.08545. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 ranks generators by the mean opinion score for overall impression. Human viewers also assessed text consistency, realness and technical quality. Table 1 lists duration and frame rate. The authors used 148 prompts and 1,735 independently generated videos.',
  parts: {
    textVideoConsistency: { name: 'Text-video consistency', unit: 'score', better: 'higher' },
    realness: { name: 'Realness', unit: 'score', better: 'higher' },
    technicalQuality: { name: 'Technical quality', unit: 'score', better: 'higher' },
  },
  stats: { duration: { name: 'Video duration', unit: 'seconds' }, frameRate: { name: 'Frames per second', unit: 'count' } },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '441d68b64215c094a34e',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 1,
      figureDigest: '2dd6605979600259ac46',
      names: { '2': 'Runway Gen-3 Alpha', '5': 'PixVerse V2' },
      metrics: { textVideoConsistency: 2, realness: 3, technicalQuality: 4 },
      supplements: [
        {
          anchor: 'S3.T1',
          digest: '3a9a2c5a3dfb3cd193a8',
          rows: [2, 4, 3, 9, 7, 5, 6, 8, 10, 12, 13, 11],
          model: 0,
          metrics: { duration: [1, 1, 'seconds'], frameRate: [2, 1, 'fps'] },
          labels: { 'Runway Gen-3': 'Runway Gen-3 Alpha', 'Pixverse V2': 'PixVerse V2' },
          figureDigest: '6f8264ecab7063b0131f',
        },
      ],
    },
  ],
});
