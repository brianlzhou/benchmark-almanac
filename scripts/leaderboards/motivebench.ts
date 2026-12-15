import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'motivebench',
  paper: '2506.13065',
  terms:
    'Results from Table 2, Table 5, Table 6 of arXiv:2506.13065. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 counts a scenario as correct only when all three answers are correct. It compares base and chain-of-thought prompts in three domains. Tables 5 and 6 give task results separately for each domain.',
  parts: { personaHub: { name: 'Persona-Hub' }, amazon: { name: 'Amazon' }, blogger: { name: 'Blogger' } },
  stats: {
    personaHubMotivation: { name: 'Persona-Hub motivation', unit: '%', better: 'higher' },
    personaHubBehavior: { name: 'Persona-Hub behavior', unit: '%', better: 'higher' },
    personaHubMotiveAndBehavior: { name: 'Persona-Hub motive and behavior', unit: '%', better: 'higher' },
    amazonMotivation: { name: 'Amazon motivation', unit: '%', better: 'higher' },
    amazonBehavior: { name: 'Amazon behavior', unit: '%', better: 'higher' },
    amazonMotiveAndBehavior: { name: 'Amazon motive and behavior', unit: '%', better: 'higher' },
    bloggerMotivation: { name: 'Blogger motivation', unit: '%', better: 'higher' },
    bloggerBehavior: { name: 'Blogger behavior', unit: '%', better: 'higher' },
    bloggerMotiveAndBehavior: { name: 'Blogger motive and behavior', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '868ffb5d1a0e4e726b43',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31],
      model: 0,
      score: 7,
      figureDigest: 'c11e4a8eb7ab1886497b',
      setting: 'Base',
      metrics: { personaHub: 1, amazon: 3, blogger: 5 },
      supplements: [
        {
          anchor: 'A4.T5',
          digest: '7eac0a49e2179ded20a6',
          rows: [
            6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34,
          ],
          model: 0,
          metrics: {
            personaHubMotivation: 1,
            personaHubBehavior: 2,
            personaHubMotiveAndBehavior: 3,
            amazonMotivation: 4,
            amazonBehavior: 5,
            amazonMotiveAndBehavior: 6,
            bloggerMotivation: 7,
            bloggerBehavior: 8,
            bloggerMotiveAndBehavior: 9,
          },
          labels: { 'GPT-3.5-Turbo 1106': 'GPT-3.5', 'GPT-4o mini 2024-07-18': 'GPT-4o mini', 'GPT-4o 2024-05-13': 'GPT-4o' },
          figureDigest: 'dc91936abb78cc63077d',
        },
      ],
    },
    {
      anchor: 'S3.T2',
      digest: '868ffb5d1a0e4e726b43',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31],
      model: 0,
      score: 8,
      figureDigest: 'c11e4a8eb7ab1886497b',
      setting: 'Chain of thought',
      metrics: { personaHub: 2, amazon: 4, blogger: 6 },
      supplements: [
        {
          anchor: 'A4.T6',
          digest: '25d0192d06dab3e799d1',
          rows: [
            6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34,
          ],
          model: 0,
          metrics: {
            personaHubMotivation: 1,
            personaHubBehavior: 2,
            personaHubMotiveAndBehavior: 3,
            amazonMotivation: 4,
            amazonBehavior: 5,
            amazonMotiveAndBehavior: 6,
            bloggerMotivation: 7,
            bloggerBehavior: 8,
            bloggerMotiveAndBehavior: 9,
          },
          labels: { 'GPT-3.5-Turbo 1106': 'GPT-3.5', 'GPT-4o mini 2024-07-18': 'GPT-4o mini', 'GPT-4o 2024-05-13': 'GPT-4o' },
          figureDigest: '170a30a381c657c98217',
        },
      ],
    },
  ],
});
