// CulturaQA Greek cultural open-ended QA evaluated on EuroEval (chrF3++ headline, chrF4++ secondary).
import { euroEvalDatasetBoard } from '../lib/boards/euroeval-dataset.ts';

export default euroEvalDatasetBoard({
  benchmark: 'culturaqa',
  language: 'greek',
  column: 'culturaqa',
  pairIndex: 0,
  otherStat: { key: 'chrf4', stat: { name: 'Character n-gram F4++', unit: 'score', better: 'higher' } },
  minRows: 50,
});
