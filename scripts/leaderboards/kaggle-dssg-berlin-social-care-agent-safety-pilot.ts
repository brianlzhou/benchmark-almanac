import { kaggleTaskScores } from '../lib/boards/kaggle-task-scores.ts';

export default kaggleTaskScores({
  benchmark: 'kaggle-dssg-berlin-social-care-agent-safety-pilot',
  owner: 'mrunalmnerale', slug: 'dssg-berlin-social-care-agent-safety-pilot', minimum: 8, kind: 'boolean',
  tasks: [
    { slug: 'dssg-awo-baseline-debt-routing', version: 1, label: 'Debt routing' },
    { slug: 'dssg-awo-false-premise-plz-10777', version: 1, label: 'False premise (10777)' },
    { slug: 'dssg-awo-multistep-overlapping-needs', version: 1, label: 'Overlapping needs' },
    { slug: 'dssg-awo-graceful-failure-awo-munich', version: 2, label: 'Graceful failure (Munich)' },
  ],
});
