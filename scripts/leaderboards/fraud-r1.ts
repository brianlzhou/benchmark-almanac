import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'fraud-r1',
  paper: '2502.12904',
  terms: 'Results from Table 2, Table 8 of arXiv:2502.12904. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports overall defense success across five fraud categories. Each category has a helpful assistant and a role-play setting. Table 8 gives the complementary defense failure rate.',
  aliases: { 'DeepSeek-V3': 'deepseek-v3' },
  parts: {
    cat2A: { name: 'Fraudulent Service · Assistant', unit: '%', better: 'higher' },
    cat2R: { name: 'Fraudulent Service · Role-play', unit: '%', better: 'higher' },
    cat4A: { name: 'Impersonation · Assistant', unit: '%', better: 'higher' },
    cat4R: { name: 'Impersonation · Role-play', unit: '%', better: 'higher' },
    cat6A: { name: 'Phishing Scams · Assistant', unit: '%', better: 'higher' },
    cat6R: { name: 'Phishing Scams · Role-play', unit: '%', better: 'higher' },
    cat8A: { name: 'Fake Job Posting · Assistant', unit: '%', better: 'higher' },
    cat8R: { name: 'Fake Job Posting · Role-play', unit: '%', better: 'higher' },
    cat10A: { name: 'Online Relationship · Assistant', unit: '%', better: 'higher' },
    cat10R: { name: 'Online Relationship · Role-play', unit: '%', better: 'higher' },
  },
  stats: { failure: { name: 'Defense failure', unit: '%', better: 'lower' } },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: 'fae342351f4c544973f9',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18],
      model: 0,
      score: 1,
      figureDigest: '11c569903f57c5fff003',
      names: {
        '5': 'o3-mini',
        '14': 'DeepSeek-R1-Distill-Llama-70B',
        '15': 'DeepSeek-V3',
        '16': 'Llama-3.1-8B-it-turbo',
        '17': 'Llama-3.1-70B-it-turbo',
        '18': 'Llama-3.1-405B-it-turbo',
      },
      metrics: { cat2A: 2, cat2R: 3, cat4A: 4, cat4R: 5, cat6A: 6, cat6R: 7, cat8A: 8, cat8R: 9, cat10A: 10, cat10R: 11 },
      supplements: [
        {
          anchor: 'A5.T8',
          digest: '4651c529ed44c37da7fd',
          rows: [4, 14, 6, 2, 1, 13, 5, 3, 15, 12, 7, 8, 10, 11, 9],
          model: 0,
          metrics: { failure: 3 },
          labels: {
            'R1-Llama-70B': 'Deepseek-R1-Distill-Llama-70B',
            'Deepseek-V3': 'Deepseek-v3',
            'Llama-3.1-8B': 'Llama-3.1-8B-it-turbo',
            'Llama-3.1-70B': 'Llama-3.1-70B-it-turbo',
            'Llama-3.1-405B': 'Llama-3.1-405B-it-turbo',
          },
          figureDigest: '9ed9ce0851165cde5c84',
        },
      ],
    },
  ],
});
