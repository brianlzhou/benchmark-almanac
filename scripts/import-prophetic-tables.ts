// Print the fixed report tables for review. Never merge different batches into a model score.
import { makeResolver } from './lib/models.ts';
import { dataPath, readJson } from './lib/util.ts';
import { readProphetic } from './lib/boards/prophetic-vertical-intelligence.ts';
import { checkMeasureTables } from '../src/lib/measure-tables.ts';

const ids = (file: string) => new Set(readJson<{ id: string }[]>(dataPath(file)).map(x => x.id));
const resolve = makeResolver();
const tables = await readProphetic(name => resolve(name)?.id, new Date().toISOString().slice(0,10));
checkMeasureTables(tables, ids('benchmarks.json'), ids('models.json'));
console.log(JSON.stringify(tables, null, 2));
