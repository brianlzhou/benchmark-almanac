// UniPat's Figure 1 plots mean first-attempt accuracy on 20 binary questions in three runs.
// Each additional correct answer moves the bar by 27.68 pixels in the blog and 13.65 in the PDF.
// Only one whole count fits each model bar in both images. Human cohorts use a different protocol.
// Image 2 is Figure 1 in arXiv:2601.06521v2, embedded 3200 x 1600 raster, not a page rendering.
// PDF SHA-256 013cbf359691ec442533ce45a07f8f94c338af8343d0e73b6f11e6b00bf41f20
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { fetchText } from '../lib/util.ts';
const article = 'https://www.unipat.ai/blog/BabyVision';
const feed = 'https://www.unipat.ai/static/images/babyvision/bars.jpg';
const imageHash = 'b5d811633078810ba8d1e2e2a803a44301cc9f84b1a8671dd8c043f0388a9c62';
const trials = 3,
  n = 20 * trials;

// Median top pixel at ten positions near the edges of each bar. Error bar centers
// independently agree. A 2.5 pixel tolerance is smaller than half a correct answer.
const bars: [string, number, number][] = [
  ['Grok4', 1718, 1013],
  ['Claude4.5-Opus', 1636, 972],
  ['Qwen3-VL-Plus', 1636, 972],
  ['Doubao-Seed-1.8', 1581, 945],
  ['GPT5.2', 1470, 890],
  ['Gemini3-Pro-Preview', 1055, 686],
];
function tally(top: number, zero: number, hundred: number) {
  const step = (zero - hundred) / n;
  const matches = Array.from({ length: n + 1 }, (_, k) => k).filter((k) => Math.abs(zero - top - k * step) <= 2.5);
  if (matches.length !== 1) throw Error('BabyVision-Mini bar is off the scoring scale');
  return matches[0];
}
export function miniRows(html: string, data = bars): LeaderboardRow[] {
  if (
    !html.includes('BabyVision-Mini (20 questions)') ||
    !html.includes('average pass@1 accuracy for 3 random runs') ||
    !html.includes('/static/images/babyvision/bars.jpg')
  )
    throw Error('BabyVision-Mini protocol changed');
  if (data.length !== bars.length || data.some(([name], i) => name !== bars[i][0]))
    throw Error('BabyVision-Mini model labels changed');
  return data.map(([model, blog, pdf]) => {
    const correct = tally(blog, 1801.5, 141);
    if (correct !== tally(pdf, 1053.5, 234.5)) throw Error('BabyVision-Mini figures disagree');
    return { model, score: (correct * 100) / n, trials, metrics: { correct }, link: article + '#figure1' };
  });
}
const board: Leaderboard = {
  benchmark: 'babyvision-mini',
  url: article + '#figure1',
  feed,
  static: 'paper',
  terms: 'UniPat AI publishes the pilot chart on its public website and in the paper.',
  headline:
    'We inferred the pass@1 scores from Figure 1. Each bar fits one possible total across 20 questions and three runs.',
  stats: {
    correct: {
      name: 'Correct answers across three runs',
      unit: 'count',
      better: 'higher',
      note: 'We inferred this count from the chart, out of 60 attempts.',
    },
  },
  aliases: { 'Claude4.5-Opus': 'claude-opus-4-5', 'Gemini3-Pro-Preview': 'gemini-3-pro' },
  async fetch() {
    return chartRows(feed, imageHash, miniRows(await fetchText(article)));
  },
};
export default board;
