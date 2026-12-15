// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'o3',
    score: 100,
    setting: 'Function calling, 5×5 to 15×15, English and Icelandic',
    metrics: { english: 100, icelandic: 100 },
  },
];
const board: Leaderboard = {
  headline:
    'Section 4.1 reports perfect navigation success for o3 across all 11 maze sizes in both languages. Figure 2 defines full success as 100%. The main experiment covers 5×5 through 15×15. Section 4.3 also describes single trials on larger mazes.',
  parts: {
    english: { name: 'English', unit: '%', better: 'higher', group: 'Language' },
    icelandic: { name: 'Icelandic', unit: '%', better: 'higher', group: 'Language' },
  },
  benchmark: 'mazeeval',
  terms:
    'Results from Sections 3.1 and 3.5–4.3, Figures 2–3 and Table 1 (pages 3–5) of arXiv:2507.20395. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2507.20395',
  feed: 'https://arxiv.org/pdf/2507.20395',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'cb34308306ef2fdbb56d2452cd12ceef2e04b44c85d0e87d05715154cc66e88c', rows);
  },
};
export default board;
