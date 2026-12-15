// Kannada-MNIST (Kaggle competition standings, classification accuracy in %).
import { kaggleCompetitionBoard } from '../lib/boards/kaggle-competition.ts';

export default kaggleCompetitionBoard({
  benchmark: 'kannada-mnist',
  slug: 'Kannada-MNIST',
  competitionId: 16017,
  scale: 100,
  minRows: 500,
});
