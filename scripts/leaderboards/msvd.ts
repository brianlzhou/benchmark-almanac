import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// CaReBench, Appendix Table 6 (A0.T6), MSVD half, six recall columns. The preceding paragraph specifies zero-shot testing with 32 input frames.
const rows: PaperComponents[] = [
  {
    model: 'CLIP ViT-B/16',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 37, t2vR5: 64.2, t2vR10: 74.1, v2t: 60.5, v2tR5: 79.9, v2tR10: 87.5 },
  },
  {
    model: 'CLIP ViT-L/14',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 41.1, t2vR5: 68.8, t2vR10: 77.5, v2t: 68.1, v2tR5: 85.5, v2tR10: 91.8 },
  },
  {
    model: 'LanguageBind',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 50, t2vR5: 77.7, t2vR10: 85.6, v2t: 75.1, v2tR5: 90, v2tR10: 94.2 },
  },
  {
    model: 'Long-CLIP B/14 (as reported by CaReBench)',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 40.4, t2vR5: 68, t2vR10: 77.7, v2t: 63.4, v2tR5: 81.6, v2tR10: 87.8 },
  },
  {
    model: 'Long-CLIP L/14',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 46.5, t2vR5: 73.5, t2vR10: 82, v2t: 69.3, v2tR5: 86, v2tR10: 90.3 },
  },
  {
    model: 'InternVideo2 stage 2 1B (without match head)',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 53, t2vR5: 79.1, t2vR10: 87.2, v2t: 74.6, v2tR5: 88.5, v2tR10: 93.4 },
  },
  {
    model: 'LLaVA-NeXT-Video 7B (CaReBench contrastive training)',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 47.3, t2vR5: 75.7, t2vR10: 83.7, v2t: 51.9, v2tR5: 74.3, v2tR10: 81.8 },
  },
  {
    model: 'InternVL2 8B (CaReBench contrastive training)',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 47.7, t2vR5: 75.9, t2vR10: 83.9, v2t: 64.2, v2tR5: 81.3, v2tR10: 87.2 },
  },
  {
    model: 'MiniCPM-V 2.6 (CaReBench contrastive training)',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 50.5, t2vR5: 78.7, t2vR10: 85.8, v2t: 69.1, v2tR5: 84.6, v2tR10: 90.2 },
  },
  {
    model: 'Tarsier 7B (CaReBench contrastive training)',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 52.1, t2vR5: 79.7, t2vR10: 86.5, v2t: 67.8, v2tR5: 88.8, v2tR10: 93.1 },
  },
  {
    model: 'Qwen2-VL 7B (CaReBench contrastive training)',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 53.3, t2vR5: 79.7, t2vR10: 86.5, v2t: 73.7, v2tR5: 89.6, v2tR10: 92.4 },
  },
  {
    model: 'CaRe',
    setting: 'Zero-shot · 32 frames',
    metrics: { t2v: 52.6, t2vR5: 79.2, t2vR10: 86.6, v2t: 74.6, v2tR5: 87.9, v2tR10: 92.4 },
  },
];

const board: Leaderboard = {
  host: 'CaReBench',
  benchmark: 'msvd',
  url: 'https://arxiv.org/abs/2501.00513',
  feed: 'https://arxiv.org/html/2501.00513',
  terms: 'Results from arXiv:2501.00513.',
  static: 'paper',
  headline:
    'We average recall at rank one for text-to-video and video-to-text retrieval. CaReBench tests both directions with 32 frames and no MSVD fine-tuning.',
  parts: {
    t2v: { name: 'Text to video', unit: '%', better: 'higher', group: 'Recall at 1' },
    v2t: { name: 'Video to text', unit: '%', better: 'higher', group: 'Recall at 1' },
  },
  stats: {
    t2vR5: { name: 'Text to video · Recall at 5', unit: '%', better: 'higher' },
    t2vR10: { name: 'Text to video · Recall at 10', unit: '%', better: 'higher' },
    v2tR5: { name: 'Video to text · Recall at 5', unit: '%', better: 'higher' },
    v2tR10: { name: 'Video to text · Recall at 10', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '637ae5a987cb4b241b0e44873fb3c502fdefc865982c5a1fb53e5004222220f6',
      completePaperScores(rows, { kind: 'mean', keys: ['t2v', 'v2t'] }),
    );
  },
};
export default board;
