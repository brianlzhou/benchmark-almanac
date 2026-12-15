import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'norwegian-review-corpus',
  name: 'NoRecClassification',
  dataset: 'mteb/norec_classification',
  metric: 'accuracy',
  unit: '%',
  headline: 'Review sentiment classification accuracy under MTEB’s NoRec protocol.',
  minRows: 180,
});
