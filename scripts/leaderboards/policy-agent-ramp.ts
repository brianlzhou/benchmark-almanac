// Ramp compares expense-policy decisions with human reviewers. Its chart plots disagreement and unsure rates
// as multiples of the best model's rate (1.00x is best), so the score is that disagreement multiple.
import type { Leaderboard } from './types.ts';
import { rampArray, rampBundle, rampTerms } from './accounting-autocoding-ramp.ts';

const board: Leaderboard = {
  stats: { unsureRateMultiple: { name: 'Unsure rate multiple', unit: 'score', better: 'lower' } },
  chart: {
    title: 'Disagreement rate vs. unsure rate',
    x: { key: 'score', label: 'Disagreement rate (multiple of best)', unit: 'score', better: 'lower' },
    y: { key: 'unsureRateMultiple', label: 'Unsure rate (multiple of best)', unit: 'score', better: 'lower' },
    note: 'Each axis reports the model rate as a multiple of the lowest observed rate, matching the frontier chart in Ramp Labs financial benchmarks.',
  },
  benchmark: 'policy-agent-ramp', url: 'https://builders.ramp.com/post/financial-benchmarks', feed: 'https://builders.ramp.com/post/financial-benchmarks', terms: rampTerms,
  async fetch() {
    const runs = rampArray<{name:string, normDisagreement:number, normUnsure:number}>(await rampBundle(), 'normDisagreement',33);
    return runs.map(r => {
      if (!r.name || ![r.normDisagreement,r.normUnsure].every(Number.isFinite)) throw new Error('Incomplete policy agent result');
      const setting = r.name.match(/-(none|low|medium|high|xhigh|minimal)$/)?.[1];
      return { model:setting ? r.name.slice(0,-setting.length-1) : r.name, setting, score:r.normDisagreement,
        metrics:{ unsureRateMultiple:r.normUnsure } };
    });
  },
};
export default board;
