import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// CounterCurate, Findings of ACL 2024, Table 1 and §4.2, p. 15487. Three test subsets after the 4:1 split.
const rows: PaperComponents[] = [
  {
    model: 'OpenCLIP ViT-B/32 LAION-2B',
    setting: 'Contrastive · paired images · original',
    metrics: { lr: 50.55, ab: 52.8, both: 51.56 },
  },
  {
    model: 'OpenCLIP ViT-B/32 LAION-2B with CounterCurate training',
    setting: 'Contrastive · paired images · fine-tuned',
    metrics: { lr: 75.88, ab: 91.52, both: 84.9 },
  },
  {
    model: 'LLaVA-1.5 (size unspecified)',
    setting: 'Generative · original image · original',
    metrics: { lr: 61.84, ab: 56.69, both: 59.17 },
  },
  {
    model: 'LLaVA-1.5 with CounterCurate training (size unspecified)',
    setting: 'Generative · original image · fine-tuned',
    metrics: { lr: 95.72, ab: 96.21, both: 96.0 },
  },
];

const board: Leaderboard = {
  benchmark: 'flickr30k-positions',
  url: 'https://aclanthology.org/2024.findings-acl.915/',
  feed: 'https://aclanthology.org/2024.findings-acl.915.pdf',
  terms: 'The authors publish these results in the ACL Anthology.',
  static: 'paper',
  headline:
    'We average accuracy across horizontal, vertical and mixed positions. CLIP compares captions on paired images. LLaVA chooses a caption for the original image.',
  parts: {
    lr: { name: 'Left and right only', unit: '%', better: 'higher' },
    ab: { name: 'Above and below only', unit: '%', better: 'higher' },
    both: { name: 'Both position types', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '4f67724da5775be188198a117e6b71fb4ecd07f50ae7efbecfd0970054a33561',
      completePaperScores(rows, { kind: 'mean', keys: ['lr', 'ab', 'both'] }),
    );
  },
};
export default board;
