import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'birdsnap',
  name: 'Birdsnap',
  dataset: 'mteb/birdsnap',
  metric: 'accuracy',
  unit: '%',
  headline: 'Bird species classification accuracy. The probe and zero-shot settings use the same categories.',
  minRows: 45,
  zeroShot: { name: 'BirdsnapZeroShot', dataset: 'mteb/BirdsnapZeroShot', minRows: 39 },
});
