// CoNLL-2002 Dutch NER evaluated on EuroEval (Micro-F1 without MISC headline, Micro-F1 secondary).
import { euroEvalDatasetBoard } from '../lib/boards/euroeval-dataset.ts';

export default euroEvalDatasetBoard({
  benchmark: 'conll-2002-named-entity-recognition',
  language: 'dutch',
  column: 'conll_nl',
  pairIndex: 0,
  otherStat: { key: 'microF1', stat: { name: 'Micro-F1 (all entities)', unit: '%', better: 'higher' } },
  minRows: 200,
});
