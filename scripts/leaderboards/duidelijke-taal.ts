// EuroEval tasks.py declares METEOR followed by SARI for simplification.
import { euroEvalTestRuns } from '../lib/boards/misc1-euroeval.ts';

export default euroEvalTestRuns({
  benchmark: 'duidelijke-taal', language: 'dutch', variant: 'generative',
  column: 'duidelijke_taal', name: 'METEOR', secondary: 'SARI', minimum: 121,
});
