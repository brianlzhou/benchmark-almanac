import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'miracl-vision',
  name: 'MIRACLVisionRetrieval',
  dataset: 'mteb/miracl-vision',
  metric: 'ndcg_at_5',
  unit: 'score',
  headline: 'Visual document retrieval nDCG at 5 across all 18 languages, on a 0 to 1 scale.',
  minRows: 1,
  subsets: ['ar', 'bn', 'de', 'en', 'es', 'fa', 'fi', 'fr', 'hi', 'id', 'ja', 'ko', 'ru', 'sw', 'te', 'th', 'yo', 'zh'],
  splits: ['default'],
});
