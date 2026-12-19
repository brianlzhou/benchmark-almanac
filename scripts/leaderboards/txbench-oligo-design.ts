import { latchBioV1 } from '../lib/boards/latchbio-v1.ts';

export default latchBioV1({
  benchmark: 'txbench-oligo-design',
  key: 'oligo-design',
  url: 'https://benchmarks.bio/oligo-design',
  evaluations: 150,
  minimum: 35,
  metric: 'percent',
});
