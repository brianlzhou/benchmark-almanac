import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'stl-10',
  name: 'STL10',
  dataset: 'mteb/stl10',
  metric: 'accuracy',
  unit: '%',
  headline: 'Image classification accuracy under MTEB’s probe and zero-shot settings.',
  minRows: 45,
  zeroShot: { name: 'STL10ZeroShot', dataset: 'mteb/STL10ZeroShot', minRows: 40 },
});
