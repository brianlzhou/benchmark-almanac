// iWildCam 2019 FGVC6 (Kaggle competition standings, macro-F1 / accuracy scaled to %).
import { kaggleCompetitionBoard } from '../lib/boards/kaggle-competition.ts';

export default kaggleCompetitionBoard({
  benchmark: 'iwildcam-2019',
  slug: 'iwildcam-2019-fgvc6',
  competitionId: 12961,
  scale: 100,
  minRows: 200,
});
