// The judge awards points. The README explicitly labels Overall a macro-average.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { readScore, resultCells, scoreColumns } from '../lib/boards/project-score-columns.ts';

const feed = 'https://raw.githubusercontent.com/THUDM/ChatGLM-Math/HEAD/README.md';
const parts = {
  elementary: { name: 'Elementary', group: 'Category' },
  algebra: { name: 'Algebra', group: 'Elementary' },
  calculate: { name: 'Calculate', group: 'Elementary' },
  geometry: { name: 'Geometry', group: 'Elementary' },
  trigonometry: { name: 'Trigonometry', group: 'Elementary' },
  advanced: { name: 'Advanced', group: 'Category' },
  calculus: { name: 'Calculus', group: 'Advanced' },
  discrete: { name: 'Discrete math', group: 'Advanced' },
  linear: { name: 'Linear algebra', group: 'Advanced' },
  probability: { name: 'Probability', group: 'Advanced' },
};
const board: Leaderboard = {
  benchmark: 'mathusereval',
  url: 'https://github.com/THUDM/ChatGLM-Math',
  feed,
  terms: 'The ChatGLM-Math team publishes the scores in its public README without separate score reuse terms.',
  headline: 'MathUserEval reports the overall macro-average of scores from GPT-4-1106-Preview.',
  parts,
  async fetch() {
    const source = await fetchText(feed);
    if (!source.includes('MathUserEval contains a total of 545') || !source.includes('All Overall scores use Macro-Average') ||
        !source.includes('MathUserEval currently utilizes GPT-4-1106-Preview')) throw new Error('MathUserEval scoring changed');
    const data = resultCells(markdownTables(source), [
      'Model|Overall|Elementary|||||Advanced||||',
      '||Avg|algebra|calculate|geo.|tri.|Avg|calculus|discrete|linear.|Prob.',
    ], 'MathUserEval');
    // The judge reports points. The authors specify no maximum in this README.
    return checkedRows(data.map(([name, overall, ...values]) => ({
      model: guardFrontierSnapshot(name),
      score: readScore(overall, Infinity),
      metrics: scoreColumns(Object.keys(parts), values, Infinity),
    })), 12, 'MathUserEval');
  },
};
export default board;
