import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'caltech-101',
  name: 'Caltech101',
  dataset: 'mteb/Caltech101',
  metric: 'accuracy',
  unit: '%',
  headline: 'Object classification accuracy under MTEB’s probe and zero-shot settings.',
  minRows: 45,
  zeroShot: { name: 'Caltech101ZeroShot', dataset: 'mteb/Caltech101ZeroShot', minRows: 39 },
});
