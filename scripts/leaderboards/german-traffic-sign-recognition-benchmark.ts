import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'german-traffic-sign-recognition-benchmark',
  name: 'GTSRB',
  dataset: 'mteb/wds_gtsrb',
  metric: 'accuracy',
  unit: '%',
  headline: 'Traffic sign classification accuracy under MTEB’s probe and zero-shot settings.',
  minRows: 53,
  zeroShot: { name: 'GTSRBZeroShot', dataset: 'mteb/GTSRBZeroShot', minRows: 40 },
});
