import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'poem-sentiment',
  name: 'PoemSentimentClassification',
  dataset: 'mteb/PoemSentimentClassification',
  metric: 'accuracy',
  unit: '%',
  headline: 'Mean sentiment classification accuracy across the test and validation splits.',
  minRows: 175,
  splits: ['test', 'validation'],
});
