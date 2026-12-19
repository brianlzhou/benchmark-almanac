import { latchBioV1 } from '../lib/boards/latchbio-v1.ts';

export default latchBioV1({
  benchmark: 'biosecbench-sti-viral',
  key: 'biosecbench-sti-viral',
  url: 'https://benchmarks.bio/sti-viral',
  evaluations: 41,
  minimum: 35,
  metric: 'percent',
});
