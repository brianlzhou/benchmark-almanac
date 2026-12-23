// Print a reviewed report for a manual merge. Supply its actual retrieval day and the unmodified public HTML on stdin.
// node scripts/import-flawbench-tables.ts YYYY-MM-DD < report.html
import { readFileSync } from 'node:fs';
import { makeResolver } from './lib/models.ts';
import { dataPath, readJson } from './lib/util.ts';
import { readFlawBench } from './lib/boards/flawbench.ts';
import { checkMeasureTables } from '../src/lib/measure-tables.ts';

const ids = (file: string) => new Set(readJson<{ id: string }[]>(dataPath(file)).map(x => x.id));
const resolve = makeResolver();
const result = readFlawBench(readFileSync(0, 'utf8'), name => resolve(name, '2026-12-18')?.id, process.argv[2]);
checkMeasureTables(result, ids('benchmarks.json'), ids('models.json'));
console.log(JSON.stringify(result, null, 2));
