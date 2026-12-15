import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'dynacode',
  paper: '2503.10452',
  terms: 'Results from Table 2, Table 4 of arXiv:2503.10452. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports mean pass@1 across four DynaCode complexity levels. The authors give a variation term for each mean. Table 4 reports pass@3 on the same four levels.',
  parts: {
    unit1: { name: 'Unit 1', unit: '%', better: 'higher' },
    unit2: { name: 'Unit 2', unit: '%', better: 'higher' },
    unit3: { name: 'Unit 3', unit: '%', better: 'higher' },
    unit4: { name: 'Unit 4', unit: '%', better: 'higher' },
  },
  stats: {
    passAt1Unit1ReportedVariation: { name: 'Pass at 1 · Unit 1 · Reported variation', unit: 'score', better: 'lower' },
    passAt1Unit2ReportedVariation: { name: 'Pass at 1 · Unit 2 · Reported variation', unit: 'score', better: 'lower' },
    passAt1Unit3ReportedVariation: { name: 'Pass at 1 · Unit 3 · Reported variation', unit: 'score', better: 'lower' },
    passAt1Unit4ReportedVariation: { name: 'Pass at 1 · Unit 4 · Reported variation', unit: 'score', better: 'lower' },
    passAt1AverageReportedVariation: { name: 'Pass at 1 · Average · Reported variation', unit: 'score', better: 'lower' },
    passAt3Unit1: { name: 'Pass at 3 · Unit 1', unit: '%', better: 'higher' },
    passAt3Unit2: { name: 'Pass at 3 · Unit 2', unit: '%', better: 'higher' },
    passAt3Unit3: { name: 'Pass at 3 · Unit 3', unit: '%', better: 'higher' },
    passAt3Unit4: { name: 'Pass at 3 · Unit 4', unit: '%', better: 'higher' },
    passAt3Average: { name: 'Pass at 3 · Average', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '11dca86b0edffbd3aa0d',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: [8, 1, 'meanBracketSd'],
      figureDigest: 'fde32beadceb2f1a6f51',
      parameterCounts: { '5': 32, '6': 176, '7': 176, '8': 34, '9': 15, '10': 7, '11': 405, '12': 70, '13': 8 },
      metrics: {
        unit1: [4, 1, 'meanBracketSd'],
        unit2: [5, 1, 'meanBracketSd'],
        unit3: [6, 1, 'meanBracketSd'],
        unit4: [7, 1, 'meanBracketSd'],
        passAt1Unit1ReportedVariation: [4, 1, 'bracketSd'],
        passAt1Unit2ReportedVariation: [5, 1, 'bracketSd'],
        passAt1Unit3ReportedVariation: [6, 1, 'bracketSd'],
        passAt1Unit4ReportedVariation: [7, 1, 'bracketSd'],
        passAt1AverageReportedVariation: [8, 1, 'bracketSd'],
      },
      supplements: [
        {
          anchor: 'A4.T4',
          digest: '8058aa835ed5fffe08ab',
          rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
          model: 0,
          metrics: { passAt3Unit1: 4, passAt3Unit2: 5, passAt3Unit3: 6, passAt3Unit4: 7, passAt3Average: 8 },
          figureDigest: '2b2a369368c66f8b202c',
        },
      ],
    },
  ],
});
