// EuroEval tasks.py declares MCC followed by accuracy for the knowledge task.
import { euroEvalTestRuns } from '../lib/boards/misc1-euroeval.ts';

export default euroEvalTestRuns({
  benchmark: 'danske-talemader', language: 'danish', variant: 'all_models',
  column: 'danske_talemaader', name: 'Matthews correlation coefficient', secondary: 'Accuracy', minimum: 316,
});
