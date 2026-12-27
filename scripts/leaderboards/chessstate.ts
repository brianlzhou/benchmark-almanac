import { kaggleTaskScores } from '../lib/boards/kaggle-task-scores.ts';

export default kaggleTaskScores({
  benchmark: 'chessstate', owner: 'syedasimalishah', slug: 'chessstate-exact-chess-board-reconstruction',
  boardVersion: 1, minimum: 6, kind: 'fraction',
  tasks: [{ slug: 'chessstate', name: 'ChessState', version: 1, label: 'Final position' }],
});
