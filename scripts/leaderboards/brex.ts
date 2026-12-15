import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'brex',
  paper: '2505.18542',
  terms:
    'Results from Table 4, Table 2, Table 3 of arXiv:2505.18542. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 reports dependency identification F1 for the ExIde pipeline. Tables 2 and 3 break down rule extraction and logical operator F1 across five prompts. The paper’s proportions appear as percentages here.',
  harnesses: 'system',
  stats: {
    ruleExtractionF1P1: { name: 'Rule extraction F1 · P1', unit: '%', better: 'higher' },
    ruleExtractionF1P2: { name: 'Rule extraction F1 · P2', unit: '%', better: 'higher' },
    ruleExtractionF1P3: { name: 'Rule extraction F1 · P3', unit: '%', better: 'higher' },
    ruleExtractionF1P4: { name: 'Rule extraction F1 · P4', unit: '%', better: 'higher' },
    ruleExtractionF1P5: { name: 'Rule extraction F1 · P5', unit: '%', better: 'higher' },
    ruleExtractionF1Average: { name: 'Rule extraction F1 · Average', unit: '%', better: 'higher' },
    logicalOperatorF1P1: { name: 'Logical operator F1 · P1', unit: '%', better: 'higher' },
    logicalOperatorF1P2: { name: 'Logical operator F1 · P2', unit: '%', better: 'higher' },
    logicalOperatorF1P3: { name: 'Logical operator F1 · P3', unit: '%', better: 'higher' },
    logicalOperatorF1P4: { name: 'Logical operator F1 · P4', unit: '%', better: 'higher' },
    logicalOperatorF1P5: { name: 'Logical operator F1 · P5', unit: '%', better: 'higher' },
    logicalOperatorF1Average: { name: 'Logical operator F1 · Average', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: '8474b8f8db83f1a360be',
      rows: [2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      model: 0,
      score: [1, 100],
      figureDigest: 'c90b9a7586bda9c6ffc7',
      harness: 'ExIde',
      supplements: [
        {
          anchor: 'S5.T2',
          digest: '0e437abba7f1ffda1810',
          rows: [2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          model: 0,
          metrics: {
            ruleExtractionF1P1: [1, 100],
            ruleExtractionF1P2: [2, 100],
            ruleExtractionF1P3: [3, 100],
            ruleExtractionF1P4: [4, 100],
            ruleExtractionF1P5: [5, 100],
            ruleExtractionF1Average: [6, 100],
          },
          labels: { 'Gemini-2.5-Flash': 'Gemini-2.5-flash', 'Gemini-2.5-Pro': 'Gemini-2.5-pro' },
          figureDigest: 'ea545fd1b0682fd63cc5',
        },
        {
          anchor: 'S5.T3',
          digest: '346adb8a797dd212b8e2',
          rows: [2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          model: 0,
          metrics: {
            logicalOperatorF1P1: [1, 100],
            logicalOperatorF1P2: [2, 100],
            logicalOperatorF1P3: [3, 100],
            logicalOperatorF1P4: [4, 100],
            logicalOperatorF1P5: [5, 100],
            logicalOperatorF1Average: [6, 100],
          },
          labels: { 'Gemini-2.5-Flash': 'Gemini-2.5-flash', 'Gemini-2.5-Pro': 'Gemini-2.5-pro' },
          figureDigest: '14a587dc20da9ddc4970',
        },
      ],
    },
  ],
});
