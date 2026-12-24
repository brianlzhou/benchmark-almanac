import { kagglePublishedScores } from '../lib/boards/kaggle-published-scores.ts';

export default kagglePublishedScores({
  owner: 'subashjayakumar', slug: 'claimflip', kind: 'fraction',
  headline: 'Kaggle reports a score from 0 to 1 for the insurance claims task.',
  tasks: [{ slug: 'claimflip', name: 'claimflip', version: 1, label: 'ClaimFlip' }],
});
