import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'decompilebench-reverse',
  paper: '2505.11340',
  terms: 'Results from Table 3 of arXiv:2505.11340. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports average recompilation success and coverage equivalence across five optimization levels. The paper evaluates Claude 3.5 Sonnet on a smaller sample and this comparison omits that row.',
  parts: {
    recompilationO0: { name: 'Recompilation · O0', unit: '%', better: 'higher' },
    recompilationO1: { name: 'Recompilation · O1', unit: '%', better: 'higher' },
    recompilationO2: { name: 'Recompilation · O2', unit: '%', better: 'higher' },
    recompilationO3: { name: 'Recompilation · O3', unit: '%', better: 'higher' },
    recompilationOs: { name: 'Recompilation · Os', unit: '%', better: 'higher' },
    coverageEquivalenceO0: { name: 'Coverage equivalence · O0', unit: '%', better: 'higher' },
    coverageEquivalenceO1: { name: 'Coverage equivalence · O1', unit: '%', better: 'higher' },
    coverageEquivalenceO2: { name: 'Coverage equivalence · O2', unit: '%', better: 'higher' },
    coverageEquivalenceO3: { name: 'Coverage equivalence · O3', unit: '%', better: 'higher' },
    coverageEquivalenceOs: { name: 'Coverage equivalence · Os', unit: '%', better: 'higher' },
  },
  stats: { coverageEquivalence: { name: 'Coverage equivalence', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: 'ee184c151675055bdb7c',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: [6, 100],
      figureDigest: 'fc6784277a436f2869e6',
      metrics: {
        recompilationO0: [1, 100],
        recompilationO1: [2, 100],
        recompilationO2: [3, 100],
        recompilationO3: [4, 100],
        recompilationOs: [5, 100],
        coverageEquivalenceO0: [7, 100],
        coverageEquivalenceO1: [8, 100],
        coverageEquivalenceO2: [9, 100],
        coverageEquivalenceO3: [10, 100],
        coverageEquivalenceOs: [11, 100],
        coverageEquivalence: [12, 100],
      },
    },
  ],
});
