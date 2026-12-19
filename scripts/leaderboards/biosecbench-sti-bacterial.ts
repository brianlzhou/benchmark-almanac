import { latchBioV1 } from '../lib/boards/latchbio-v1.ts';

export default latchBioV1({
  benchmark: 'biosecbench-sti-bacterial',
  key: 'biosecbench-sti-bacterial',
  url: 'https://benchmarks.bio/sti-bacterial',
  evaluations: 42,
  minimum: 37,
  metric: 'percent',
});
