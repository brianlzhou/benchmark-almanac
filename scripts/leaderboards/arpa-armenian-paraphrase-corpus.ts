import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'arpa-armenian-paraphrase-corpus',
  name: 'ArmenianParaphrasePC',
  dataset: 'mteb/ArmenianParaphrasePC',
  metric: 'max_ap',
  unit: 'score',
  headline: 'Average precision for Armenian paraphrase detection, using MTEB’s best similarity function.',
  minRows: 175,
});
