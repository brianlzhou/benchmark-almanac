// Print a review candidate from an archived copy of the paper. Do not update the live score store.
// node scripts/refresh-xyeval.ts <paper.html> <retrieval date YYYY-MM-DD>
import { readFileSync } from 'node:fs';
import { checkMeasureTables } from '../src/lib/measure-tables.ts';
import { parseXYEval, xyEvalId } from './lib/boards/xyeval-google.ts';

const args = process.argv.slice(2);
if (args.length !== 2) throw new Error('Expected an XYEval HTML file and its retrieval date');
const tables = { [xyEvalId]: parseXYEval(readFileSync(args[0], 'utf8'), args[1]) };
const modelIds = JSON.parse(readFileSync(new URL('../data/models.json', import.meta.url), 'utf8')) as { id: string }[];
checkMeasureTables(tables, new Set([xyEvalId]), new Set(modelIds.map((m) => m.id)));
process.stdout.write(JSON.stringify(tables, null, 2) + '\n');
