import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'video-bench-gen',
  paper: '2504.04907',
  terms: 'Results from Table 1 of arXiv:2504.04907. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 gives the overall rank across video quality and alignment. Lower ranks are better. The nine individual ratings use higher scores for better results.',
  parts: {
    imaging: { name: 'Imaging', unit: 'score', better: 'higher', group: 'Video quality' },
    aesthetic: { name: 'Aesthetic', unit: 'score', better: 'higher', group: 'Video quality' },
    temporal: { name: 'Temporal', unit: 'score', better: 'higher', group: 'Video quality' },
    motion: { name: 'Motion', unit: 'score', better: 'higher', group: 'Video quality' },
    videoText: { name: 'Video-text', unit: 'score', better: 'higher', group: 'Video-condition alignment' },
    objectClass: { name: 'Object class', unit: 'score', better: 'higher', group: 'Video-condition alignment' },
    color: { name: 'Color', unit: 'score', better: 'higher', group: 'Video-condition alignment' },
    action: { name: 'Action', unit: 'score', better: 'higher', group: 'Video-condition alignment' },
    scene: { name: 'Scene', unit: 'score', better: 'higher', group: 'Video-condition alignment' },
  },
  stats: {
    videoQualityRank: { name: 'Video quality rank', unit: 'score', better: 'lower' },
    videoConditionAlignmentRank: { name: 'Video-condition alignment rank', unit: 'score', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: '983ce9f58bf0e39644f1',
      rows: [3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 12,
      figureDigest: '316294fdace15ed8a39a',
      metrics: {
        imaging: 1,
        aesthetic: 2,
        temporal: 3,
        motion: 4,
        videoText: 6,
        objectClass: 7,
        color: 8,
        action: 9,
        scene: 10,
        videoQualityRank: 5,
        videoConditionAlignmentRank: 11,
      },
    },
  ],
});
