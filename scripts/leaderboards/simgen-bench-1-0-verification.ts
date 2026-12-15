import type { Leaderboard } from './types.ts';
import { bounded, feed, interval, models, rate, simgen, terms } from '../lib/boards/simgen.ts';

const board: Leaderboard = {
  benchmark: 'simgen-bench-1-0-verification', url: feed + '#counterfactuals', feed, terms,
  headline: 'Physical Reality measures verdict accuracy at medium effort across 73 pairs of working and faulty simulations.',
  parts: { standard: 'Standard', adversarial: 'Adversarial' },
  stats: {
    correct: { name: 'Correct verdicts', unit: 'count', better: 'higher' },
    standardCorrect: { name: 'Correct standard verdicts', unit: 'count', better: 'higher' },
    adversarialCorrect: { name: 'Correct adversarial verdicts', unit: 'count', better: 'higher' },
    timeouts: { name: 'Timeouts', unit: 'count', better: 'lower' },
    wallSeconds: { name: 'Average wall time', unit: 'seconds', better: 'lower' },
  },
  async fetch() {
    const data = await simgen('verification');
    // The separate effort sweep covers only 20 adversarial audits, and cannot supply whole-suite scores.
    const runs = data('Model|Unified (N = 146)|Wilson 95% CI|Standard (126)|Adversarial (20)|Timeouts|Avg wall s', 5);
    const seen = new Set<string>();
    return runs.map(([model, result, ci, standard, adversarial, timeout, wall]) => {
      if (!models.includes(model) || seen.has(model)) throw new Error('Bad SimGen audit row');
      seen.add(model);
      const { score, passed } = rate(result, 146);
      const basic = rate(standard, 126), hard = rate(adversarial, 20);
      if (basic.passed + hard.passed !== passed) throw new Error('Inconsistent SimGen audit totals');
      return { model, setting: 'medium', score, ...interval(ci, score), metrics: {
        correct: passed, standard: basic.score, standardCorrect: basic.passed, adversarial: hard.score, adversarialCorrect: hard.passed,
        timeouts: bounded(timeout, 146, true), wallSeconds: bounded(wall, 900),
      } };
    });
  },
};
export default board;
