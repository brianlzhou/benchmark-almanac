// MIT CSAIL Vision, Places365 README, Performance of the Places365-CNNs, second figure (table1.jpg).
// Test set of Places205, columns Top-1 acc. and Top-5 acc., all six rows. Both readings agree.
// Places205-VGG cross-check at http://places.csail.mit.edu/downloadCNN.html, Places-CNNs available to be downloaded.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const feed = "http://places2.csail.mit.edu/models_places365/table1.jpg";
const digest = '9b0afe2eec08220a68be9559f65fa2edd80092b8419bf67047ab4bf098510529';

const board: Leaderboard = {
  benchmark: "places205",
  url: "https://github.com/CSAILVision/places365#performance-of-the-places365-cnns",
  feed,
  host: "MIT CSAIL",
  static: 'paper',
  terms: "MIT publishes this table on the open Places site and embeds it in its repository. The digest protects the original HTTP image. No restricted data is read.",
  headline: "Top-1 accuracy on the Places205 test set. MIT reports top-5 accuracy alongside it. The last two rows identify competition teams.",
  stats: {
    top5: { name: "Top-5 accuracy", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const rows = await checkedImageRows(feed, digest, [
      { model: 'ImageNet-AlexNet feature+SVM', score: 40.80, metrics: { top5: 70.20 } },
      { model: 'Places205-AlexNet', score: 50.04, metrics: { top5: 81.10 } },
      { model: 'Places205-GoogLeNet', score: 55.50, metrics: { top5: 85.66 } },
      { model: 'Places205-VGG', score: 58.90, metrics: { top5: 87.70 }, setting: '10-crop' },
      { model: 'SamExynos', score: 64.10, metrics: { top5: 90.65 } },
      { model: 'SIAT MMLAB', score: 62.34, metrics: { top5: 89.66 } },
    ]);
    return checkedRows(rows, 6, 'Places205');
  },
};
export default board;
