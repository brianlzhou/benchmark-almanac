import { kagglePublishedScores } from '../lib/boards/kaggle-published-scores.ts';

export default kagglePublishedScores({
  owner: 'snaykey', slug: 'doublets-word-ladders', kind: 'fraction',
  headline: 'Kaggle reports the mean of the five group scores. Each group scores from 0 to 1.',
  tasks: [
    { slug: 'doublets-three-letter-ladders', name: 'Doublets: Three-Letter Ladders', version: 2, label: 'Three letters' },
    { slug: 'doublets-four-letter-ladders', name: 'Doublets: Four-Letter Ladders', version: 2, label: 'Four letters' },
    { slug: 'doublets-five-letter-ladders', name: 'Doublets: Five-Letter Ladders', version: 2, label: 'Five letters' },
    { slug: 'doublets-lewis-carroll-originals', name: 'Doublets: Lewis Carroll Originals', version: 2, label: 'Lewis Carroll originals' },
    { slug: 'doublets-impossible-pairs', name: 'Doublets: Impossible Pairs', version: 4, label: 'Impossible pairs' },
  ],
});
