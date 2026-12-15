// AlloCine French sentiment classification evaluated on EuroEval (Macro-F1 headline, MCC secondary).
import { euroEvalDatasetBoard } from '../lib/boards/euroeval-dataset.ts';

export default euroEvalDatasetBoard({
  benchmark: 'allocine',
  language: 'french',
  column: 'allocine',
  pairIndex: 1,
  otherStat: { key: 'mcc', stat: { name: 'Matthews correlation coefficient', unit: '%', better: 'higher' } },
  minRows: 200,
});
