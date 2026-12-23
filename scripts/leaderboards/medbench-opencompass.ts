import { periodBoard } from '../lib/boards/medbench-period.ts';

// In January–May 2024 the only published LLM ranking was the self-test board.
// Submission names such as GPT4 and ChatGPT do not establish model snapshots.
export default periodBoard('v1', 'medbench-opencompass',
  'The 2024 self-test leaderboard reports an overall score out of 100 across evaluation sets. Each row represents a public submission.');
