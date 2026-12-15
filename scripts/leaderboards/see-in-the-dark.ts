import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Chen et al., Learning to See in the Dark, CVPR 2018, Table 3, PDF p. 7, rows 1–5.
const rows: PaperComponents[] = [
  { model: 'SID U-net', metrics: { sony: 28.88, sonyssim: 0.787, fuji: 26.61, fujissim: 0.68 } },
  { model: 'SID CAN', metrics: { sony: 27.4, sonyssim: 0.792, fuji: 25.71, fujissim: 0.71 } },
  { model: 'SID U-net (sRGB input)', metrics: { sony: 17.4, sonyssim: 0.554, fuji: 25.11, fujissim: 0.648 } },
  { model: 'SID U-net (SSIM loss)', metrics: { sony: 28.64, sonyssim: 0.817, fuji: 26.2, fujissim: 0.685 } },
  { model: 'SID U-net (L2 loss)', metrics: { sony: 28.47, sonyssim: 0.784, fuji: 26.51, fujissim: 0.68 } },
];

const board: Leaderboard = {
  benchmark: 'see-in-the-dark',
  url: 'https://openaccess.thecvf.com/content_cvpr_2018/papers/Chen_Learning_to_See_CVPR_2018_paper.pdf',
  feed: 'https://openaccess.thecvf.com/content_cvpr_2018/papers/Chen_Learning_to_See_CVPR_2018_paper.pdf',
  terms: 'The result source is Chen et al., Learning to See in the Dark, CVPR 2018, Table 3, page 7, rows 1–5.',
  static: 'paper',
  headline:
    'We average the reported mean peak signal-to-noise ratios in dB for Sony and Fuji. Each camera has equal weight.',
  parts: {
    sony: { name: 'Sony PSNR (dB)', unit: 'score', better: 'higher' },
    fuji: { name: 'Fuji PSNR (dB)', unit: 'score', better: 'higher' },
  },
  stats: {
    sonyssim: { name: 'Sony structural similarity', unit: 'score', better: 'higher' },
    fujissim: { name: 'Fuji structural similarity', unit: 'score', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '249d6b91704ea2e9497bbb42466be42e645f810cdef4a8abb939145c0c2803c5',
      completePaperScores(rows, { kind: 'mean', keys: ['sony', 'fuji'] }),
    );
  },
};
export default board;
