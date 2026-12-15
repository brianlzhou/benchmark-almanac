import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://spinbench.github.io/rankings.html';
const board: Leaderboard = {
  benchmark: 'spin-bench', url, feed: url,
  terms: 'The authors publish SPIN-Bench rankings on GitHub Pages, with no robots.txt restriction on this page.',
  headline: 'Average of planning accuracy and nine game metrics. The board converts the four Hanabi scores to percentages before averaging.',
  parts: {
    planning: { name: 'Planning accuracy', group: 'Classical planning', unit: '%' },
    nStep: { name: 'N-step', group: 'Classical planning', unit: '%' },
    ticTacToe: { name: 'Tic-tac-toe', group: 'Draw rate', unit: '%' },
    connect4: { name: 'Connect Four', group: 'Draw rate', unit: '%' },
    chess: { name: 'Chess', group: 'Draw rate', unit: '%' },
    connect4Top3: { name: 'Connect Four', group: 'Top three moves', unit: '%' },
    chessTop3: { name: 'Chess', group: 'Top three moves', unit: '%' },
    hanabi2: { name: 'Two players', group: 'Hanabi' },
    hanabi3: { name: 'Three players', group: 'Hanabi' },
    hanabi4: { name: 'Four players', group: 'Hanabi' },
    hanabi5: { name: 'Five players', group: 'Hanabi' },
  },
  async fetch() {
    const [[head, labels, ...body]] = tables(await fetchText(url));
    const expected = 'Plan Acc|N-Step|TTT DR|C4 DR|CH DR|C4 T3|CH T3|2P|3P|4P|5P';
    if (head.at(-1)?.text !== 'Avg. Score ↑' || labels.slice(2, -1).map((c) => c.text.replace(' ↑', '')).join('|') !== expected) {
      throw new Error('SPIN-Bench: changed result headers');
    }
    const rows = body.map(([, name, ...cells]) => {
      if (cells.length !== 12 || cells.some((c) => !c.text || !(+c.text >= 0 && +c.text <= 100))) throw new Error('SPIN-Bench: invalid score');
      const values = cells.map((c) => +c.text);
      const score = values.pop()!;
      const avg = values.reduce((sum, v, i) => sum + (i === 1 ? 0 : i >= 7 ? 4 * v : v), 0) / 10;
      if (Math.abs(avg - score) > 0.15 || values.slice(7).some((v) => v > 25)) throw new Error('SPIN-Bench: inconsistent average');
      return { model: guardW4Snapshot(name.text), score, metrics: Object.fromEntries(Object.keys(board.parts!).map((k, i) => [k, values[i]])) };
    });
    return verifyRows(rows, 11, 'SPIN-Bench');
  },
};
export default board;
