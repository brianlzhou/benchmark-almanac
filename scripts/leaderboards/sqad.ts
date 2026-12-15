// SQAD Czech reading comprehension evaluated on EuroEval (F1 headline, Exact Match secondary).
import { euroEvalDatasetBoard } from '../lib/boards/euroeval-dataset.ts';

export default euroEvalDatasetBoard({
  benchmark: 'sqad',
  language: 'czech',
  column: 'sqad',
  pairIndex: 0,
  otherStat: { key: 'em', stat: { name: 'Exact match', unit: '%', better: 'higher' } },
  minRows: 100,
});
