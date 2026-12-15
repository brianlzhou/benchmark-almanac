import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'bucc-2018-bitext-mining-shared-task',
  name: 'BUCC.v2',
  dataset: 'mteb/bucc-bitext-mining',
  metric: 'f1',
  unit: '%',
  headline: 'Mean bitext mining F1 across four language pairs on MTEB’s BUCC v2 task, expressed as a percentage.',
  minRows: 167,
  subsets: ['de-en', 'fr-en', 'ru-en', 'zh-en'],
});
