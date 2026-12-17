import { liveBenchRelease, parseRelease, releaseEntries } from '../lib/boards/livebench-v1.ts';

const date = '2024-11-25';
export const entries = releaseEntries(date);
export const parseNovember2024 = (table: string, categories: string) => parseRelease(date, table, categories);
export default liveBenchRelease(date);
