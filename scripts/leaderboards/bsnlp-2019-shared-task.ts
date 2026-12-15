// BSNLP 2019 Bulgarian NER evaluated on EuroEval (Micro-F1 without MISC headline, Micro-F1 secondary).
import { euroEvalDatasetBoard } from '../lib/boards/euroeval-dataset.ts';

export default euroEvalDatasetBoard({
  benchmark: 'bsnlp-2019-shared-task',
  language: 'bulgarian',
  column: 'bg_ner_bsnlp',
  pairIndex: 0,
  otherStat: { key: 'microF1', stat: { name: 'Micro-F1 (all entities)', unit: '%', better: 'higher' } },
  minRows: 80,
});
