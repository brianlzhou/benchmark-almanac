import { periodBoard } from '../lib/boards/medbench-period.ts';
import { v6Labels } from '../lib/boards/medbench-v6.ts';

// v6 is the public leaderboard period. It does not identify a paper edition.
export default periodBoard('v6', 'medbench-opencompass-v6-llm',
  'The December 2026 leaderboard reports an overall score out of 100 across five dimensions. Self-test submissions appear separately.', { ...v6Labels });
