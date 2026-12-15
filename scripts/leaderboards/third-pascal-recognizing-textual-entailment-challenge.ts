import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'third-pascal-recognizing-textual-entailment-challenge',
  name: 'RTE3',
  dataset: 'mteb/RTE3',
  metric: 'max_ap',
  unit: 'score',
  headline: 'Mean average precision for textual entailment across the four language splits in MTEB’s RTE3 task.',
  minRows: 175,
  subsets: ['de', 'en', 'fr', 'it'],
});
