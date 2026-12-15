import { kaggleVersioned } from '../lib/boards/kaggle-versioned.ts';

export default kaggleVersioned({
  benchmark: 'steu-kaggle',
  owner: 'diogoff',
  slug: 'emotional-understanding-of-llms',
  kind: 'fraction',
  tasks: [{ slug: 'steu-accuracy', version: 1 }],
  headline: 'Kaggle reports accuracy and a confidence interval for its sole STEU task.',
});
