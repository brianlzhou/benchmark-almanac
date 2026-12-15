// Trivia-ET Estonian trivia knowledge evaluated on EuroEval (Accuracy headline, MCC secondary).
import { euroEvalDatasetBoard } from '../lib/boards/euroeval-dataset.ts';

export default euroEvalDatasetBoard({
  benchmark: 'trivia-et',
  language: 'estonian',
  column: 'trivia_et',
  pairIndex: 1,
  otherStat: { key: 'mcc', stat: { name: 'Matthews correlation coefficient', unit: '%', better: 'higher' } },
  minRows: 150,
});
