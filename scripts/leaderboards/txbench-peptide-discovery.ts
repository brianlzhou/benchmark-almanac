import { latchBioV1 } from '../lib/boards/latchbio-v1.ts';

export default latchBioV1({
  benchmark: 'txbench-peptide-discovery',
  key: 'peptide-discovery',
  url: 'https://benchmarks.bio/peptide-discovery',
  evaluations: 20,
  minimum: 37,
  metric: 'percent',
});
