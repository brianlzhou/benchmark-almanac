// Natural Questions in Icelandic evaluated on EuroEval (F1 headline, Exact Match secondary).
import { euroEvalDatasetBoard } from '../lib/boards/euroeval-dataset.ts';

export default euroEvalDatasetBoard({
  benchmark: 'natural-questions-in-icelandic',
  language: 'icelandic',
  column: 'nqii',
  pairIndex: 0,
  otherStat: { key: 'em', stat: { name: 'Exact match', unit: '%', better: 'higher' } },
  minRows: 200,
});
