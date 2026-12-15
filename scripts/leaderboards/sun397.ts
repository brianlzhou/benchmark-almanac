import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'sun397',
  name: 'SUN397',
  dataset: 'mteb/sun397',
  metric: 'accuracy',
  unit: '%',
  headline: 'Scene classification accuracy under MTEB’s probe and zero-shot settings.',
  minRows: 53,
  zeroShot: { name: 'SUN397ZeroShot', dataset: 'mteb/SUN397ZeroShot', minRows: 40 },
});
