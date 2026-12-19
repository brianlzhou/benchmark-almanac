import { latchBioV1 } from '../lib/boards/latchbio-v1.ts';

export default latchBioV1({
  benchmark: 'nextexperimentprediction-longevity',
  key: 'longevitybench',
  url: 'https://benchmarks.bio/nepbench-longevity',
  evaluations: 36,
  minimum: 37,
  metric: 'Brier skill',
});
