import { kaggleTaskScores } from '../lib/boards/kaggle-task-scores.ts';

export default kaggleTaskScores({
  benchmark: 'kaggle-hypebench', owner: 'alexanderjacb', slug: 'hypebench', minimum: 7, kind: 'fraction',
  tasks: [
    { slug: 'hype-email-saturation', name: 'hype_email_saturation', version: 3, label: 'Email saturation' },
    { slug: 'bullshit-detector', name: 'bullshit_detector', version: 1, label: 'Detection' },
    { slug: 'bullshit-detector-hard', name: 'bullshit_detector_hard', version: 2, label: 'Detection (hard)' },
  ],
});
