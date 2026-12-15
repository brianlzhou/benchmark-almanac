import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'multilingual-hatecheck',
  name: 'MultiHateClassification',
  dataset: 'mteb/multi-hatecheck',
  metric: 'accuracy',
  unit: '%',
  headline: 'Mean hate speech classification accuracy across all 11 languages.',
  minRows: 172,
  subsets: ['ara', 'cmn', 'deu', 'eng', 'fra', 'hin', 'ita', 'nld', 'pol', 'por', 'spa'],
});
