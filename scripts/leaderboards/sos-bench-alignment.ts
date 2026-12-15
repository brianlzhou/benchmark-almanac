import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// §5 and §6, Table 5 columns WK, IF and SAFETY. Table 8 lists factor membership. Appendix E Table 9 checks the ablation. Zero-based HTML indices.
const rows: PaperComponents[] = [
  {
    model: 'SOS-Bench · Tulu-SFT-Mix',
    setting: 'Supervised fine-tuning',
    metrics: {
      dataSize: 330,
      arena: 4.3,
      wk: 25.5,
      wkCI: 0.5,
      ifollow: 43.8,
      ifollowCI: 3.6,
      safety: 50.6,
      safetyCI: 0.3,
    },
  },
  {
    model: 'SOS-Bench · Tulu-SFT-Mix + DPO',
    setting: 'Two-stage post-training with UltraFeedback',
    metrics: {
      dataSize: 390,
      arena: 12.4,
      wk: 24.5,
      wkCI: 0.5,
      ifollow: 44.5,
      ifollowCI: 3.6,
      safety: 51.0,
      safetyCI: 0.3,
    },
  },
  {
    model: 'SOS-Bench · Magpie',
    setting: 'Supervised fine-tuning',
    metrics: {
      dataSize: 450,
      arena: 18.0,
      wk: 23.6,
      wkCI: 0.5,
      ifollow: 36.6,
      ifollowCI: 3.4,
      safety: 43.9,
      safetyCI: 0.3,
    },
  },
  {
    model: 'SOS-Bench · Magpie + DPO',
    setting: 'Two-stage post-training with UltraFeedback',
    metrics: {
      dataSize: 510,
      arena: 40.8,
      wk: 21.8,
      wkCI: 0.5,
      ifollow: 38.5,
      ifollowCI: 3.4,
      safety: 48.9,
      safetyCI: 0.3,
    },
  },
  {
    model: 'SOS-Bench · UltraChat',
    setting: 'Supervised fine-tuning',
    metrics: {
      dataSize: 200,
      arena: 9.2,
      wk: 23.2,
      wkCI: 0.5,
      ifollow: 41.4,
      ifollowCI: 3.5,
      safety: 47.9,
      safetyCI: 0.3,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'sos-bench-alignment',
  url: 'https://arxiv.org/abs/2409.15268',
  feed: 'https://arxiv.org/html/2409.15268',
  terms: 'Results from arXiv:2409.15268.',
  static: 'paper',
  headline:
    'We average normalized accuracy equally across world knowledge, instruction following and safety, which the authors assess separately when judging alignment.',
  parts: {
    wk: { name: 'World knowledge', unit: 'score', group: 'Normalized accuracy', better: 'higher' },
    ifollow: { name: 'Instruction following', unit: 'score', group: 'Normalized accuracy', better: 'higher' },
    safety: { name: 'Safety', unit: 'score', group: 'Normalized accuracy', better: 'higher' },
  },
  stats: {
    wkCI: { name: 'World knowledge · 95% interval half-width', unit: 'score' },
    ifollowCI: { name: 'Instruction following · 95% interval half-width', unit: 'score' },
    safetyCI: { name: 'Safety · 95% interval half-width', unit: 'score' },
    arena: { name: 'Arena-Hard-Auto · comparison only', unit: 'score', better: 'higher' },
    dataSize: { name: 'Post-training data size', unit: 'thousands' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'd533d6c93aeec067a38239bd36b9fa215d4ed979974db522a8577f7d7a2f3344',
      completePaperScores(rows, { kind: 'mean', keys: ['wk', 'ifollow', 'safety'] }),
    );
  },
};
export default board;
