import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'cyrillic-turkic-language-identification',
  name: 'CyrillicTurkicLangClassification',
  dataset: 'mteb/CyrillicTurkicLangClassification',
  metric: 'accuracy',
  unit: '%',
  headline: 'Language identification accuracy on the MTEB test split.',
  minRows: 175,
});
