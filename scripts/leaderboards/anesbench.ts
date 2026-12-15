import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'anesbench',
  paper: '2504.02404',
  terms:
    'Results from Table 3, Table 4, Table 11 of arXiv:2504.02404. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Tables 3, 4 and 11 report average accuracy across English and Chinese AnesBench. The published averages for several Qwen3 rows differ from the mean of the displayed language totals. Each column retains the authors’ value.',
  parts: {
    englishSystem1: { name: 'English · System 1', unit: '%', better: 'higher' },
    englishSystem1X: { name: 'English · System 1.x', unit: '%', better: 'higher' },
    englishSystem2: { name: 'English · System 2', unit: '%', better: 'higher' },
    englishTotal: { name: 'English · Total', unit: '%', better: 'higher' },
    chineseSystem1: { name: 'Chinese · System 1', unit: '%', better: 'higher' },
    chineseSystem1X: { name: 'Chinese · System 1.x', unit: '%', better: 'higher' },
    chineseSystem2: { name: 'Chinese · System 2', unit: '%', better: 'higher' },
    chineseTotal: { name: 'Chinese · Total', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '596eb45180599e36e150',
      rows: [3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27],
      model: 0,
      score: [12, 100],
      figureDigest: '4962a46be31e26df9fb5',
      metrics: {
        englishSystem1: [2, 100],
        englishSystem1X: [3, 100],
        englishSystem2: [4, 100],
        englishTotal: [5, 100],
        chineseSystem1: [7, 100],
        chineseSystem1X: [8, 100],
        chineseSystem2: [9, 100],
        chineseTotal: [10, 100],
      },
    },
    {
      anchor: 'S4.T4',
      digest: 'e3cb9b0071cd872eee40',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      model: 0,
      score: [11, 100],
      figureDigest: '51ffdc8b6a3982a541d8',
      settings: { '3': 'SFT', '4': 'SFT + GRPO', '6': 'SFT', '7': 'SFT + GRPO', '9': 'SFT', '10': 'SFT + GRPO' },
      metrics: {
        englishSystem1: [3, 100],
        englishSystem1X: [4, 100],
        englishSystem2: [5, 100],
        englishTotal: [6, 100],
        chineseSystem1: [7, 100],
        chineseSystem1X: [8, 100],
        chineseSystem2: [9, 100],
        chineseTotal: [10, 100],
      },
    },
    {
      anchor: 'A3.T11',
      digest: 'd16fb09d5ba4bf036e1b',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: [3, 100],
      figureDigest: '57e4938e29262e99fd15',
      settings: { '2': 'AnesR1', '4': 'AnesR1', '6': 'AnesR1' },
      metrics: { englishTotal: [1, 100], chineseTotal: [2, 100] },
    },
  ],
});
