import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'trec-covid',
  name: 'TRECCOVID',
  dataset: 'mteb/trec-covid',
  metric: 'ndcg_at_10',
  unit: 'score',
  headline: 'Document retrieval nDCG at 10, on a 0 to 1 scale.',
  minRows: 293,
});
