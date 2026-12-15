import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'arguana-counterargs',
  name: 'ArguAna',
  dataset: 'mteb/arguana',
  metric: 'ndcg_at_10',
  unit: 'score',
  headline: 'Counterargument retrieval, measured by nDCG at 10 on a 0 to 1 scale.',
  minRows: 288,
});
