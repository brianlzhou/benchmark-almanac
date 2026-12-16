import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'emotion-dair-ai',
  name: 'EmotionClassification',
  dataset: 'mteb/emotion',
  metric: 'accuracy',
  unit: '%',
  headline:
    'MTEB v1 reports accuracy on 2,000 test messages. The task specifies 16 training examples per label. This leaderboard uses the original split. Training overlap indicates whether the embedding model trained on this task.',
  // Preserve differences smaller than one hundredth of a percentage point.
  preserveScorePrecision: true,
  minRows: 200,
});
