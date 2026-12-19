import { latchBioV1 } from '../lib/boards/latchbio-v1.ts';

export default latchBioV1({
  benchmark: 'neurosignalbench',
  key: 'neurosignalbench',
  url: 'https://benchmarks.bio/neurosignal',
  evaluations: 70,
  minimum: 40,
  metric: 'percent',
});
