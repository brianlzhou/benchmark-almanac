import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'sentences-involving-compositional-knowledge',
  name: 'SICK-R',
  dataset: 'mteb/sickr-sts',
  metric: 'cosine_spearman',
  unit: 'score',
  headline: 'Spearman correlation between cosine similarity and human relatedness ratings on SICK-R.',
  minRows: 257,
});
