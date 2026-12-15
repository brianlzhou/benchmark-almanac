import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'a2-bench',
  paper: '2504.02436',
  terms: 'Results from Table 1 of arXiv:2504.02436. The paper lists CC BY 4.0.',
  headline:
    'Table 1 compares four video generators on the comprehensive score. It reports eight additional ratings, including consistency with supplied references and image-text similarity.',
  stats: {
    iDConsistency: { name: 'ID Consistency', unit: 'score', better: 'higher' },
    objectConsistency: { name: 'Object Consistency', unit: 'score', better: 'higher' },
    backgroundConsistency: { name: 'Background Consistency', unit: 'score', better: 'higher' },
    imageQuality: { name: 'Image Quality', unit: 'score', better: 'higher' },
    aestheticQuality: { name: 'Aesthetic Quality', unit: 'score', better: 'higher' },
    motionSmoothness: { name: 'Motion Smoothness', unit: 'score', better: 'higher' },
    dynamicDegree: { name: 'Dynamic Degree', unit: 'score', better: 'higher' },
    imageTextSimilarity: { name: 'Image-Text Similarity', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T1',
      digest: '74ffd4f3e60974af6933',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 9,
      figureDigest: '151d148066c24a508c3d',
      transpose: true,
      metrics: {
        iDConsistency: 1,
        objectConsistency: 2,
        backgroundConsistency: 3,
        imageQuality: 4,
        aestheticQuality: 5,
        motionSmoothness: 6,
        dynamicDegree: 7,
        imageTextSimilarity: 8,
      },
    },
  ],
});
