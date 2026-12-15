import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'gaokao-mm',
  paper: '2402.15745',
  terms: 'Results from Table 2 of arXiv:2402.15745. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports zero-shot accuracy across all eight GAOKAO-MM subjects. Section 3.1 describes the rule-based extraction of final answers.',
  aliases: { 'LLaVA-1.5-7B': 'llava-v1-5-7b', 'Gemini-Pro-Vision': 'gemini-1-0-pro-vision' },
  parts: {
    chinese: { name: 'Chinese', unit: '%', better: 'higher', group: 'Subject' },
    mathematics: { name: 'Mathematics', unit: '%', better: 'higher', group: 'Subject' },
    physics: { name: 'Physics', unit: '%', better: 'higher', group: 'Subject' },
    chemistry: { name: 'Chemistry', unit: '%', better: 'higher', group: 'Subject' },
    biology: { name: 'Biology', unit: '%', better: 'higher', group: 'Subject' },
    politics: { name: 'Politics', unit: '%', better: 'higher', group: 'Subject' },
    history: { name: 'History', unit: '%', better: 'higher', group: 'Subject' },
    geography: { name: 'Geography', unit: '%', better: 'higher', group: 'Subject' },
  },
  blocks: [
    {
      anchor: 'S2.T2',
      digest: 'b174fb5898e76cae5c6a',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 1,
      figureDigest: '3299e13450a7c9ffa4ae',
      setting: 'Zero-shot',
      settings: {
        '2': 'Zero-shot, no simultaneous multi-image input',
        '3': 'Zero-shot, no simultaneous multi-image input',
        '4': 'Zero-shot, no simultaneous multi-image input',
        '5': 'Zero-shot, no simultaneous multi-image input',
      },
      weightRows: {
        '1': true,
        '2': true,
        '3': true,
        '4': true,
        '5': true,
        '6': true,
        '7': true,
        '8': false,
        '9': false,
        '10': false,
      },
      parameterCounts: { '2': 6, '4': 7, '5': 13 },
      metrics: { chinese: 2, mathematics: 3, physics: 4, chemistry: 5, biology: 6, politics: 7, history: 8, geography: 9 },
    },
  ],
});
