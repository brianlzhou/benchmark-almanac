import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'multivox',
  paper: '2507.10859',
  terms: 'Results from Table 2 of arXiv:2507.10859. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports average contextual appropriateness. A GPT-4 judge evaluates each answer on a scale of 1 to 5. The grounding percentages describe visual and speech cues separately.',
  parts: {
    acousticScene: { name: 'Acoustic scene', unit: 'rating', better: 'higher', group: 'Skill domain' },
    paralanguage: { name: 'Paralanguage', unit: 'rating', better: 'higher', group: 'Skill domain' },
    speakerProfile: { name: 'Speaker profile', unit: 'rating', better: 'higher', group: 'Skill domain' },
  },
  stats: {
    ground1: { name: 'Acoustic scene · Visual grounding', unit: '%', better: 'higher' },
    ground2: { name: 'Acoustic scene · Speech grounding', unit: '%', better: 'higher' },
    ground3: { name: 'Paralanguage · Visual grounding', unit: '%', better: 'higher' },
    ground4: { name: 'Paralanguage · Speech grounding', unit: '%', better: 'higher' },
    ground5: { name: 'Speaker profile · Visual grounding', unit: '%', better: 'higher' },
    ground6: { name: 'Speaker profile · Speech grounding', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '1d3cc3c904f3c7109c2e',
      rows: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15],
      model: 0,
      score: 11,
      figureDigest: '0f6bde5f1adee929d5cf',
      names: { '4': 'Mini-Omni2', '8': 'MiniCPM-o2.6', '11': 'Qwen2.5-Omni-7B', '12': 'Qwen2.5-Omni-7B' },
      settings: { '12': 'Chain of thought' },
      weightRows: {
        '4': true,
        '5': true,
        '6': true,
        '7': true,
        '8': true,
        '9': true,
        '10': true,
        '11': true,
        '12': true,
        '14': false,
        '15': false,
      },
      parameterCounts: { '4': 7.0, '5': 1.6, '6': 7.0, '7': 7.0, '8': 8.0, '9': 8.7, '10': 5.6, '11': 7.0, '12': 7.0 },
      metrics: {
        acousticScene: 4,
        paralanguage: 7,
        speakerProfile: 10,
        ground1: 2,
        ground2: 3,
        ground3: 5,
        ground4: 6,
        ground5: 8,
        ground6: 9,
      },
    },
  ],
});
