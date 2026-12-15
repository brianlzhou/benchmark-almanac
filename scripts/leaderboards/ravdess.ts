import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'ravdess',
  name: 'RAVDESSAVClassification',
  dataset: 'mteb/RAVDESS_AV',
  metric: 'accuracy',
  unit: '%',
  headline: 'Emotion classification accuracy on the audio and video recordings in MTEB’s audiovisual evaluation.',
  minRows: 14,
});
