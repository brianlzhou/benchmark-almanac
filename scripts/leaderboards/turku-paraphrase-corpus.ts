import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'turku-paraphrase-corpus',
  name: 'FinParaSTS',
  dataset: 'mteb/FinParaSTS',
  metric: 'cosine_spearman',
  unit: 'score',
  headline: 'Spearman correlation between cosine similarity and Finnish paraphrase ratings, averaged across test and validation splits.',
  minRows: 175,
  splits: ['test', 'validation'],
});
