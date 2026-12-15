// CVPR 2018 WAD Video Segmentation Challenge (Kaggle competition standings, mAP in %).
import { kaggleCompetitionBoard } from '../lib/boards/kaggle-competition.ts';

export default kaggleCompetitionBoard({
  benchmark: 'cvpr-2018-workshop-on-autonomous-driving-challenges',
  slug: 'cvpr-2018-autonomous-driving',
  competitionId: 8899,
  scale: 100,
  minRows: 100,
});
