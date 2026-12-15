import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'kurdisent',
  name: 'KurdishSentimentClassification',
  dataset: 'mteb/KurdishSentimentClassification',
  metric: 'accuracy',
  unit: '%',
  headline: 'Sentiment classification accuracy on the MTEB test split.',
  minRows: 175,
});
