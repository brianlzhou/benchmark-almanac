import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// All four models use the same Codex CLI build. Table 2 ranks them by
// mean reward, including the attempts without a layout. The pass counts
// in Table 13 use nested tests on these same attempts.
export default publishedArxiv({
  benchmark: 'ams-layoutbench',
  paper: '2612.24915',
  terms: 'The authors publish aggregate results in Tables 2, 3 and 13 on arXiv.',
  headline: 'Mean reward covers 18 circuits with three attempts each. Each model runs in Codex CLI 0.164.0 at maximum effort. Cost covers model calls per attempt at December 11, 2026 prices and excludes verification.',
  costPer: 'task',
  reference: ['Codex CLI'],
  harnesses: 'model',
  stats: {
    physical: { name: 'Physical pass rate', unit: '%', better: 'higher' },
    functional: { name: 'Full functional pass rate', unit: '%', better: 'higher' },
    optimization: { name: 'Mean optimization score', unit: 'score', better: 'higher', note: 'Q gives failed layouts zero before the final weighting.' },
    turns: { name: 'Mean turns per attempt', unit: 'count', note: 'Model responses with recorded token usage.' },
    strictPhysical: { name: 'Strict physical pass fraction', unit: 'score', better: 'higher', note: 'Table 3 prints the physical pass rate from 0 to 1 with four decimal places.' },
    gradedPhysical: { name: 'Mean physical score', unit: 'score', better: 'higher', note: 'Partial credit for layout rules and connectivity.' },
    noLayout: { name: 'Missing layouts', unit: 'count', better: 'lower' },
    physicalFail: { name: 'Failed physical verification', unit: 'count', better: 'lower' },
    nominalFail: { name: 'First failed without mismatch', unit: 'count', better: 'lower' },
    localFail: { name: 'First failed under local mismatch', unit: 'count', better: 'lower' },
    gradientFail: { name: 'First failed under spatial gradients', unit: 'count', better: 'lower' },
    fullPass: { name: 'Passed all checks', unit: 'count', better: 'higher', note: 'Attempts out of 54.' },
    nominalSolved: { name: 'Circuits solved without mismatch', unit: 'count', better: 'higher', note: 'At least one successful attempt in three per circuit.' },
    localSolved: { name: 'Circuits solved with local mismatch', unit: 'count', better: 'higher' },
    fullSolved: { name: 'Circuits solved with local mismatch and gradients', unit: 'count', better: 'higher' },
  },
  blocks: [{
    anchor: 'S4.T2', digest: '2887fb5c02c9371d415e', figureDigest: '3507a1710b867f6491a8',
    rows: [2, 3, 4, 5], model: 0, score: 4, cost: 5, trialCount: 3,
    harness: 'Codex CLI', setting: '0.164.0, maximum reasoning effort, 10 hours per attempt',
    metrics: { physical: 1, functional: 2, optimization: 3, turns: 6 },
    supplements: [
      {
        anchor: 'S5.T3', digest: '7ddecf3287df9699b779', figureDigest: 'cdcbb9c30dfa1d6cbd1c',
        rows: [1, 2, 3, 4], model: 0, metrics: { strictPhysical: 1, gradedPhysical: 2 },
      },
      {
        anchor: 'A8.T13', digest: 'c403ee5c8bd646f12a06', figureDigest: '96a89ed6418aeddb7cae',
        rows: [2, 3, 4, 5], model: 0,
        metrics: {
          noLayout: 1, physicalFail: 2, nominalFail: 3, localFail: 4, gradientFail: 5,
          fullPass: 6, nominalSolved: 7, localSolved: 8, fullSolved: 9,
        },
      },
    ],
  }],
});
