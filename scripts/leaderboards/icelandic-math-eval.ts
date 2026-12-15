// Icelandic Math Eval. Section 5.1 gives two decimal places for both
// modes. Figure 1 displays only one. The level weights in Table 2 reproduce
// the mean of the two modes. Figures 3 and 4 and Section 5.5 give the other
// breakdowns. Recheck the printed labels if the proceedings PDF changes.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const feed = 'https://aclanthology.org/2026.lrec-1.26.pdf';
const digest = 'e28802ac626b398276ade8e317798d856b30c0fb34906582c729fc4984b8768b';
const parts = {
  level1: { name: 'Level 1', group: 'Both modes · Difficulty' },
  level2: { name: 'Level 2', group: 'Both modes · Difficulty' },
  level3: { name: 'Level 3', group: 'Both modes · Difficulty' },
  level4: { name: 'Level 4', group: 'Both modes · Difficulty' },
  level5: { name: 'Level 5', group: 'Both modes · Difficulty' },
  level6: { name: 'Level 6', group: 'Both modes · Difficulty' },
  level7: { name: 'Level 7', group: 'Both modes · Difficulty' },
  level8: { name: 'Level 8', group: 'Both modes · Difficulty' },
  level9: { name: 'Level 9', group: 'Both modes · Difficulty' },
  level10: { name: 'Level 10', group: 'Both modes · Difficulty' },
  algebra: { name: 'Algebra', group: 'Both modes · Subject' },
  numberTheory: { name: 'Number theory', group: 'Both modes · Subject' },
  geometry: { name: 'Geometry', group: 'Both modes · Subject' },
  combinatorics: { name: 'Combinatorics', group: 'Both modes · Subject' },
  image: { name: 'With diagrams', group: 'Both modes · Input' },
  textOnly: { name: 'Without diagrams', group: 'Both modes · Input' },
  multipleChoice: { name: 'Multiple-choice questions', group: 'Both modes · Original answer type' },
  numeric: { name: 'Numeric questions', group: 'Both modes · Original answer type' },
};
const stats = { noChoices: { name: 'Accuracy without answer choices', unit: '%' } };
const data: [string, number[]][] = [
  [
    'Claude Sonnet 4.5',
    [
      85.2, 88.9, 82.8, 83.6, 80.0, 76.3, 78.1, 75.0, 50.0, 30.0, 50.0, 89.4, 89.2, 70.3, 67.1, 61.2, 88.3, 81.46,
      79.17, 76.92,
    ],
  ],
  [
    'Gemini 2.5 Pro (snapshot unspecified)',
    [
      93.48, 93.4, 89.3, 93.3, 93.0, 90.2, 86.7, 88.6, 62.5, 50.0, 50.0, 95.2, 92.6, 86.5, 86.3, 81.0, 94.7, 91.5,
      88.89, 88.61,
    ],
  ],
  [
    'GPT-5',
    [
      96.01, 94.9, 90.8, 94.9, 93.8, 93.6, 89.1, 81.8, 68.8, 50.0, 100.0, 95.7, 94.5, 89.6, 86.8, 84.1, 95.7, 92.03,
      95.28, 89.19,
    ],
  ],
];
export function icelandicRows(): LeaderboardRow[] {
  const keys = [...Object.keys(parts), ...Object.keys(stats)];
  return data.map(([model, [score, ...v]]) => {
    if (v.length !== keys.length) throw Error('Incomplete icelandic-math-eval row');
    return { model, score, metrics: Object.fromEntries(v.map((n, i) => [keys[i], n])) };
  });
}
const board: Leaderboard = {
  benchmark: 'icelandic-math-eval',
  url: 'https://aclanthology.org/2026.lrec-1.26/',
  feed,
  static: 'paper',
  terms: 'Einarsson et al. publish the scores in Section 5, Figures 1, 3 and 4 and Table 2 of their LREC 2026 paper.',
  headline:
    'GPT-5 judges answers. The headline uses all 1,027 problems with choices where available. The breakdowns combine both runs, with choices and without.',
  parts,
  stats,
  async fetch() {
    return chartRows(feed, digest, icelandicRows());
  },
};
export default board;
