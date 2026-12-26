import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticleRows } from '../lib/boards/checked-arxiv-article.ts';

// §4. Table 3 (S4.T3, PDF p. 9), all five model and training-data rows, Acc. (%). Table 1, p. 8 and Appendix B Table 6 for scope checks.
const rows: LeaderboardRow[] = [
  {
    model: 'Qwen2.5-VL-7B',
    score: 56.2,
    metrics: {},
    setting: 'Base · Table 3 · 1 fps, up to 16 frames',
    params: 7,
    link: 'https://arxiv.org/html/2506.03340v2#S4.T3',
  },
  {
    model: 'Qwen2.5-VL-7B + SFT (ArrowRL post-train set)',
    score: 57.4,
    metrics: {},
    setting: 'SFT · ArrowRL post-train set · Table 3 · 1 fps, up to 16 frames',
    params: 7,
    link: 'https://arxiv.org/html/2506.03340v2#S4.T3',
  },
  {
    model: 'Qwen2.5-VL-7B + ArrowRL (LLaVA-Video-178K captions)',
    score: 57.7,
    metrics: {},
    setting: 'ArrowRL · LLaVA-Video-178K captions · Table 3 · 1 fps, up to 16 frames',
    params: 7,
    link: 'https://arxiv.org/html/2506.03340v2#S4.T3',
  },
  {
    model: 'Qwen2.5-VL-7B + ArrowRL (RTime captions)',
    score: 60.4,
    metrics: {},
    setting: 'ArrowRL · RTime captions · Table 3 · 1 fps, up to 16 frames',
    params: 7,
    link: 'https://arxiv.org/html/2506.03340v2#S4.T3',
  },
  {
    model: 'Qwen2.5-VL-7B + ArrowRL (ArrowRL post-train set)',
    score: 61.4,
    metrics: {},
    setting: 'ArrowRL · ArrowRL post-train set · Table 3 · 1 fps, up to 16 frames',
    params: 7,
    link: 'https://arxiv.org/html/2506.03340v2#S4.T3',
  },
];

const board: Leaderboard = {
  benchmark: 'aotbench',
  url: 'https://arxiv.org/abs/2506.03340v2',
  feed: 'https://arxiv.org/html/2506.03340v2',
  terms: 'Results from arXiv:2506.03340.',
  static: 'paper',
  headline:
    'We use the reported full AoTBench accuracy for each Qwen2.5-VL-7B training variant in Table 3, which differs from a simple mean of Table 1.',
  async fetch() {
    return checkedArticleRows(board.feed, 'badde85ccae705394d309456557f7416982b8014a2b5a4e5c055b4e55eab1a8e', rows);
  },
};
export default board;
