import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'opusparcus',
  name: 'OpusparcusPC',
  dataset: 'mteb/OpusparcusPC',
  metric: 'max_ap',
  unit: 'score',
  headline: 'Mean average precision across six languages and both full test and validation splits.',
  minRows: 173,
  subsets: ['de', 'en', 'fi', 'fr', 'ru', 'sv'],
  splits: ['test.full', 'validation.full'],
});
