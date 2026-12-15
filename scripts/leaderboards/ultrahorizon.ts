// UltraHorizon, arXiv 2509.21766v1. Figure 1b on page 2 and Appendix C.2 on page 28.
// Use the five printed model averages. The paper gives no rule for combining the step settings.
// The GLM and Kimi colors change across figures. Match each legend to its own bars.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const environments = [
  ['Grid', 'Mystery Grid', 50],
  ['Sequence', 'Sequence Exploration', 50],
  ['Laboratory', 'Alien Genetics Laboratory', 25],
] as const;
const modes = [
  ['fixed', 'Fixed steps'],
  ['free', 'Free steps'],
] as const;
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {};
for (const [mode, group] of modes) {
  for (const [key, name, steps] of environments) {
    parts[mode + key] = {
      name,
      group,
      note: mode === 'fixed' ? 'The authors allowed ' + steps + ' steps.' : 'The authors removed the step limit.',
      better: 'higher',
      unit: 'score',
    };
  }
}
for (const [mode, group] of modes) {
  for (const [key, name] of environments) {
    stats[mode + 'Best' + key] = {
      name: name + ', ' + group.toLowerCase() + ', score@32',
      note: 'The authors report the average of the maximum scores over 32 trials for each rule set.',
      unit: 'score',
      better: 'higher',
    };
  }
}
for (const [mode, group] of modes) {
  for (const [key, name] of environments) {
    const label = name + ', ' + group.toLowerCase();
    stats[mode + key + 'Trace'] = { name: label + ', average trace length', unit: 'tokens' };
    stats[mode + key + 'Calls'] = { name: label + ', average tool calls', unit: 'count' };
    stats[mode + key + 'Completions'] = { name: label + ', average completion tokens', unit: 'tokens' };
  }
}

// Section 4.1 expands Qwen and Kimi. Only Qwen has an explicit release suffix.
// Each row has the Figure 1b label value, Figures 3 and 4, Figures 11 and 12, and both main panels of Table 1.
// Within each panel the order is Grid, Sequence and Laboratory. Keep resource values as printed.
// prettier-ignore
const published: [string, number, number[], number[], number[], number[]][] = [
  ['Gemini-2.5-Pro', 14.33, [17.06, 3.65, 14.00, 21.33, 3.55, 18.12], [80, 35, 60, 80, 40, 60],
    [29357, 78.56, 22075, 64253, 85.33, 58125, 79290, 69.03, 29470],
    [26215, 72.18, 19960, 16322, 22.81, 25262, 45821, 32.72, 32021]],
  ['Qwen3-235b-a22b-Instruct-2507', 6.94, [7.50, 8.79, 13.87, 8.00, 2.35, 10.47], [60, 60, 50, 80, 50, 25],
    [31088, 89.25, 18392, 62015, 99.30, 35592, 52736, 66.38, 20054],
    [35998, 138.06, 11004, 21480, 24.76, 14266, 17518, 16.72, 9290]],
  ['Kimi K2-instruct', 6.73, [2.42, 2.12, 12.50, 5.62, 0.31, 14.26], [60, 40, 50, 40, 5, 60],
    [29565, 84.71, 15627, 27928, 66.91, 8378, 40328, 53.65, 9260],
    [28425, 63.12, 14341, 10507, 17.87, 4877, 21880, 41.31, 6728]],
  ['GLM-4.5', 6.68, [5.62, 2.66, 13.18, 5.00, 2.81, 12.22], [80, 40, 35, 60, 30, 25],
    [31321, 87.53, 17379, 40339, 54.00, 11569, 31321, 87.53, 17378],
    [32648, 91.22, 19611, 13623, 17.75, 7716, 76434, 132.54, 25601]],
  ['DeepSeek-V3', 4.47, [0.00, 3.44, 6.62, 0.59, 5.47, 7.36], [0, 20, 25, 20, 40, 35],
    [23018, 89.82, 13650, 53537, 92.85, 30544, 60847, 70.75, 17231],
    [30053, 109.56, 18952, 13569, 21.94, 7451, 10582, 11.69, 3091]],
];

function readRows(): LeaderboardRow[] {
  const fields = [...Object.keys(parts), ...Object.keys(stats)];
  const rows = published.map(([name, score, means, best, fixed, free]) => {
    const values = [...means, ...best, ...fixed, ...free];
    if (
      means.length !== 6 ||
      best.length !== 6 ||
      fixed.length !== 9 ||
      free.length !== 9 ||
      values.length !== fields.length ||
      values.some((value) => !Number.isFinite(value))
    )
      throw new Error('UltraHorizon: incomplete measures for ' + name);
    return {
      model: guardFrontierSnapshot(name),
      setting: 'Figure 1b, temperature 0.3, top-p 0.95, DeepSeek-R1 judge',
      score,
      metrics: Object.fromEntries(fields.map((key, i) => [key, values[i]])),
    };
  });
  return checkedRows(rows, 5, 'UltraHorizon');
}

const board: Leaderboard = {
  benchmark: 'ultrahorizon',
  url: 'https://arxiv.org/abs/2509.21766',
  feed: 'https://arxiv.org/pdf/2509.21766',
  static: 'paper',
  terms: 'Luo et al. report the results in Figures 1b, 3, 4, 11 and 12 and Table 1 of the UltraHorizon paper.',
  headline:
    'Figure 1b reports the average score across the three environments. The authors do not specify how they weight the step settings.',
  parts,
  stats,
  async fetch() {
    return paperChartRows(board.feed, '08eb1c9b7c9ad1ce97e72c51deaa73a3861d2b735dd3d2faf77332cdc467b824', readRows());
  },
};
export default board;
