// Google Cloud & YouTube-8M Video Understanding Challenge (Kaggle competition standings, GAP in %).
import { kaggleCompetitionBoard } from '../lib/boards/kaggle-competition.ts';

export default kaggleCompetitionBoard({
  benchmark: 'youtube-8m',
  slug: 'youtube8m',
  competitionId: 6049,
  scale: 100,
  minRows: 400,
});
