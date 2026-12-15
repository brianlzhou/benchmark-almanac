// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Progressive GAN', setting: 'A, original baseline with WGAN-GP', score: 8.04 },
  {
    model: 'Tuned Progressive GAN',
    setting: 'B, bilinear resampling and R1 regularization',
    score: 5.25,
    metrics: { pathFullZ: 412.0, pathEndZ: 415.3, separabilityZ: 10.78 },
  },
  { model: 'Style-based generator C', setting: 'Mapping network and styles', score: 4.85 },
  {
    model: 'Style-based generator D',
    setting: 'Learned constant input',
    score: 4.88,
    metrics: { pathFullW: 446.2, pathEndW: 376.6, separabilityW: 3.61 },
  },
  {
    model: 'Style-based generator E',
    setting: 'Noise inputs, 0% mixing regularization',
    score: 4.42,
    metrics: {
      fidLatents2: 8.22,
      fidLatents3: 12.88,
      fidLatents4: 17.41,
      pathFullW: 200.5,
      pathEndW: 160.6,
      separabilityW: 3.54,
    },
  },
  {
    model: 'Style-based generator F',
    setting: '90% mixing regularization',
    score: 4.4,
    metrics: {
      fidLatents2: 5.11,
      fidLatents3: 6.88,
      fidLatents4: 9.03,
      pathFullW: 234.0,
      pathEndW: 195.9,
      separabilityW: 3.79,
    },
  },
  {
    model: 'Style-based generator with 50% mixing',
    setting: '50% mixing regularization',
    score: 4.41,
    metrics: {
      fidLatents2: 6.1,
      fidLatents3: 8.71,
      fidLatents4: 11.61,
      pathFullW: 231.5,
      pathEndW: 182.1,
      separabilityW: 3.51,
    },
  },
  {
    model: 'Style-based generator with 100% mixing',
    setting: '100% mixing regularization',
    score: 4.83,
    metrics: { fidLatents2: 5.17, fidLatents3: 6.63, fidLatents4: 8.4 },
  },
  {
    model: 'Traditional generator, depth 8',
    setting: 'Eight mapping layers',
    score: 4.87,
    metrics: {
      pathFullZ: 896.2,
      pathEndZ: 902.0,
      separabilityZ: 170.29,
      pathFullW: 324.5,
      pathEndW: 212.2,
      separabilityW: 6.52,
    },
  },
  {
    model: 'Style-based generator, depth 0',
    setting: 'No mapping network',
    score: 5.06,
    metrics: { pathFullZ: 283.5, pathEndZ: 285.5, separabilityZ: 9.88 },
  },
  {
    model: 'Style-based generator, depth 1',
    setting: 'One mapping layer',
    score: 4.6,
    metrics: { pathFullW: 219.9, pathEndW: 209.4, separabilityW: 6.81 },
  },
  {
    model: 'Style-based generator, depth 2',
    setting: 'Two mapping layers',
    score: 4.43,
    metrics: { pathFullW: 217.8, pathEndW: 199.9, separabilityW: 6.25 },
  },
];
const board: Leaderboard = {
  headline:
    'Karras et al. report the lowest Fréchet inception distance during training against 50,000 random FFHQ training images. The generators produce 1024 × 1024 images without truncation. Table 2 uses one latent for the standard score and tests two to four latents separately. Tables 3 and 4 report path length and separability in latent spaces Z and W.',
  stats: {
    pathFullZ: { name: 'Perceptual path length, full paths in Z', unit: 'score', better: 'lower' },
    pathEndZ: { name: 'Perceptual path length, endpoints in Z', unit: 'score', better: 'lower' },
    separabilityZ: { name: 'Linear separability in Z', unit: 'score', better: 'lower' },
    pathFullW: { name: 'Perceptual path length, full paths in W', unit: 'score', better: 'lower' },
    pathEndW: { name: 'Perceptual path length, endpoints in W', unit: 'score', better: 'lower' },
    separabilityW: { name: 'Linear separability in W', unit: 'score', better: 'lower' },
    fidLatents2: {
      name: 'FID with 2 test latents',
      unit: 'score',
      better: 'lower',
      note: 'Table 2 randomizes latent codes and crossover points at test time.',
    },
    fidLatents3: {
      name: 'FID with 3 test latents',
      unit: 'score',
      better: 'lower',
      note: 'Table 2 randomizes latent codes and crossover points at test time.',
    },
    fidLatents4: {
      name: 'FID with 4 test latents',
      unit: 'score',
      better: 'lower',
      note: 'Table 2 randomizes latent codes and crossover points at test time.',
    },
  },
  benchmark: 'flickr-faces-hq-image-generation',
  terms: 'Results from Tables 1–4 (pp. 2, 5 and 7) of arXiv:1812.04948.',
  url: 'https://arxiv.org/abs/1812.04948',
  feed: 'https://arxiv.org/pdf/1812.04948',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'da4b3fd7b9d5086eae0e011c5448075c1d6144a7a7b1520d57257ce19b5aaf13', rows);
  },
};
export default board;
