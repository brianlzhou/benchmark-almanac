// Google DeepMind Success detection: ER metrics comparison chart in the Gemini Robotics ER 2 announcement.
// Image-based success detection is used as the headline score, with video-based kept as a part.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/';
const IMAGE = 'https://storage.googleapis.com/gweb-uniblog-publish-prod/images/ER_metrics_comparison_Chart.width-1200.format-webp.webp';
const SHA256 = '67af48835d189309e7b3a864d04874d329459a48717026881ab97649c01565c8';

const board: Leaderboard = {
  benchmark: 'success-detection-google',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (transcribed 2026-12-10)`,
  headline: 'Image-based success detection accuracy stands in as the headline score, with video-based accuracy kept as a part.',
  terms: 'Public Google DeepMind research results. Benchmark Almanac credits Google DeepMind and links the source.',
  aliases: {
    'Opus 5': 'claude-opus-5',
  },
  parts: {
    imageBased: { name: 'Image-based', group: 'Modality' },
    videoBased: { name: 'Video-based', group: 'Modality' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Gemini Robotics ER 2', score: 87.7, metrics: { imageBased: 87.7, videoBased: 82.4 } },
      { model: 'Opus 5', score: 83.6, metrics: { imageBased: 83.6, videoBased: 81.0 } },
      { model: 'Gemini 3.6 Flash', score: 83.3, metrics: { imageBased: 83.3, videoBased: 75.4 } },
      { model: 'GPT 5.6 Sol', score: 83.1, metrics: { imageBased: 83.1, videoBased: 74.7 } },
      { model: 'Gemini Robotics ER 1.6', score: 82.9, metrics: { imageBased: 82.9, videoBased: 76.0 } },
    ]);
  },
};

export default board;
