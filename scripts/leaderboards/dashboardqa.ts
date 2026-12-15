import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'dashboardqa',
  paper: '2508.17398',
  terms: 'Results from Table 4 of arXiv:2508.17398. The paper lists CC BY 4.0.',
  headline:
    'Table 4 reports enhanced relaxed accuracy on DashboardQA. The main setting uses screenshots. Four systems also receive the accessibility tree. The hybrid Jedi systems use GPT-4o for planning.',
  harnesses: 'system',
  parts: {
    factoid: { name: 'Factoid', unit: '%', better: 'higher' },
    multipleChoice: { name: 'Multiple choice', unit: '%', better: 'higher' },
    conversational: { name: 'Conversational', unit: '%', better: 'higher' },
    hypothetical: { name: 'Hypothetical', unit: '%', better: 'higher' },
    multiDashboard: { name: 'Multi-dashboard', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: 'd2cb84d5c7c3a54b390f',
      rows: [3, 4, 5, 6, 8, 9, 10, 11],
      model: 0,
      score: 6,
      figureDigest: '71e71e1c686a36962350',
      names: {
        '3': 'GPT-4o (snapshot unspecified)',
        '4': 'o4-mini',
        '5': 'Gemini 2.5 Pro (snapshot unspecified)',
        '6': 'OpenAI CUA',
        '8': 'Jedi-3B',
        '9': 'Jedi-7B',
        '10': 'UI-TARS-2B',
        '11': 'UI-TARS-1.5-7B',
      },
      setting: 'Screenshot',
      harnessNames: { '8': 'Jedi grounding with GPT-4o planning', '9': 'Jedi grounding with GPT-4o planning' },
      parameterCounts: { '8': 3, '9': 7, '10': 2, '11': 7 },
      modelPools: { '8': ['Jedi-3B', 'GPT-4o (snapshot unspecified)'], '9': ['Jedi-7B', 'GPT-4o (snapshot unspecified)'] },
      metrics: { factoid: 1, multipleChoice: 2, conversational: 3, hypothetical: 4, multiDashboard: 5 },
    },
    {
      anchor: 'S5.T4',
      digest: 'd2cb84d5c7c3a54b390f',
      rows: [3, 4, 5, 6],
      model: 0,
      score: 12,
      figureDigest: '71e71e1c686a36962350',
      names: {
        '3': 'GPT-4o (snapshot unspecified)',
        '4': 'o4-mini',
        '5': 'Gemini 2.5 Pro (snapshot unspecified)',
        '6': 'OpenAI CUA',
      },
      setting: 'Screenshot and accessibility tree',
      metrics: { factoid: 7, multipleChoice: 8, conversational: 9, hypothetical: 10, multiDashboard: 11 },
    },
  ],
});
