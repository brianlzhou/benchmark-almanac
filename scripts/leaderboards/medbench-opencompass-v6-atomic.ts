import { periodBoard } from '../lib/boards/medbench-period.ts';
import { v6Labels } from '../lib/boards/medbench-v6.ts';

export default periodBoard('atomic', 'medbench-opencompass-v6-atomic',
  'MedBench reports the overall score across five agent capabilities. Completion token counts cover each full run.', { ...v6Labels });
