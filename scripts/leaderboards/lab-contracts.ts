// LAB: Contracts (Harvey): Fireworks Specialized Intelligence Index publishes all-pass rubric score,
// per-task cost, and duration for Harvey's 50-task official hold-out.
import { fireworksBoard } from '../lib/boards/fireworks.ts';

const source = fireworksBoard('lab-contracts', 'legal/lab-contracts');
source.stats = {
  criteriaPass: { name: 'Criteria pass rate', unit: '%', better: 'higher' },
  strictPass: { name: 'Strict both-judges all-pass', unit: '%', better: 'higher' },
  cost_per_task: { name: 'Cost per task', unit: 'usd', better: 'lower' },
  duration_per_task: { name: 'Duration per task', unit: 'seconds', better: 'lower' },
};

export default source;
