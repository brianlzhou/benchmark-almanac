// CCPM: the benchmark's own paper reports two BERT baselines on the test set.
// These are the CCPM authors' numbers, independent of the DeepSeek release cards that also quote CCPM.
// The exact published grid is re-read, so a revised paper or a reordered row fails the board.
import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'ccpm',
  paper: '2106.01979',
  terms: 'arXiv permits these HTML paths under robots.txt; Table 2 is attributed to the CCPM authors.',
  headline: 'Accuracy on the CCPM test set, as Table 2 of the benchmark paper reports it.',
  harnesses: 'system',
  blocks: [
    {
      anchor: 'S4.T2',
      digest: 'bd23cef3dbd34d89058b',
      rows: [1, 2],
      model: 0,
      score: 1,
      setting: 'CCPM test',
    },
  ],
});
