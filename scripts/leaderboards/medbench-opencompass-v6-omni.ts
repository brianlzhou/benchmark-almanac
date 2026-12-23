import { periodBoard } from '../lib/boards/medbench-period.ts';
import { v6Labels } from '../lib/boards/medbench-v6.ts';

export default periodBoard('omni', 'medbench-opencompass-v6-omni',
  'MedBench reports an overall score across three dimensions. The self-test leaderboard reports separate evaluations.', { ...v6Labels });
