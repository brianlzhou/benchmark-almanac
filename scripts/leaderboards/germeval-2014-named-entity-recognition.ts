// GermEval 2014 German NER evaluated on EuroEval (Micro-F1 without MISC headline, Micro-F1 secondary).
import { euroEvalDatasetBoard } from '../lib/boards/euroeval-dataset.ts';

export default euroEvalDatasetBoard({
  benchmark: 'germeval-2014-named-entity-recognition',
  language: 'german',
  column: 'germeval',
  pairIndex: 0,
  otherStat: { key: 'microF1', stat: { name: 'Micro-F1 (all entities)', unit: '%', better: 'higher' } },
  minRows: 200,
});
