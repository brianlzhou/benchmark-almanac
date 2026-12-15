import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'maltese-news-categories',
  name: 'MalteseNewsClassification',
  dataset: 'mteb/MalteseNewsClassification',
  metric: 'accuracy',
  unit: '%',
  headline: 'News category classification accuracy on the MTEB test split.',
  minRows: 171,
});
