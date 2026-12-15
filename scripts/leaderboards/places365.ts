// MIT publishes its comparison as an image. Refuse a changed image until both sets of columns are checked.
import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { fetchBytes } from '../lib/util.ts';

const board: Leaderboard = {
  benchmark: 'places365',
  url: 'https://github.com/CSAILVision/places365#performance-of-the-places365-cnns',
  feed: 'http://places2.csail.mit.edu/models_places365/table2.jpg',
  static: 'paper',
  terms: 'MIT CSAIL publishes this results table in the Places365 repository under Performance of the Places365-CNNs.',
  headline: 'Top-1 test accuracy on Places365. MIT averages class scores across ten crops per image.',
  stats: {
    testTop5: { name: 'Test top-5 accuracy', unit: '%', better: 'higher' },
    valTop1: { name: 'Validation top-1 accuracy', unit: '%', better: 'higher' },
    valTop5: { name: 'Validation top-5 accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const image = await fetchBytes(this.feed);
    if (createHash('sha256').update(new Uint8Array(image)).digest('hex') !==
        '7551f18f220af8b6b6088d045cd9b414e6161c38a60a268178c8d3efc2997bc9') {
      throw new Error('Recheck the MIT Places365 validation and test table');
    }
    // The two validation columns precede the two test columns. Do not use Places205 or transfer results.
    const results: [string, number, number, number, number][] = [
      ['Places365-AlexNet', 53.17, 82.89, 53.31, 82.75],
      ['Places365-GoogLeNet', 53.63, 83.88, 53.59, 84.01],
      ['Places365-VGG', 55.24, 84.91, 55.19, 85.01],
      ['Places365-ResNet', 54.74, 85.08, 54.65, 85.07],
    ];
    return results.map(([model, valTop1, valTop5, score, testTop5]) => ({
      model, setting: '10 crops', score, metrics: { testTop5, valTop1, valTop5 },
    }));
  },
};
export default board;
