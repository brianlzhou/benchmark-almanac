// Print the seven supplementary tables for review. Keep the paper panels and score store intact.
// node scripts/refresh-vibrics.ts <project.html> <paper-data.js> <retrieved YYYY-MM-DD>
import { readFileSync } from 'node:fs';
import { checkMeasureTables, parseMeasureTables } from '../src/lib/measure-tables.ts';
import { vibricsId, vibricsTables } from './lib/boards/vibrics.ts';

const [page, data, retrieved, ...rest] = process.argv.slice(2);
if (!page || !data || !retrieved || rest.length || !/^\d{4}-\d\d-\d\d$/.test(retrieved) ||
  retrieved < '2026-12-08' || retrieved > new Date().toISOString().slice(0, 10))
  throw new Error('Expected the Vibrics project page, its paper-data.js file and a retrieval date');
const tableFile = new URL('../data/measure-tables.json', import.meta.url);
const input = readFileSync(tableFile, 'utf8');
const current = parseMeasureTables(input);
const ids = (file: string) => new Set((JSON.parse(readFileSync(new URL('../data/' + file, import.meta.url), 'utf8')) as
  { id: string }[]).map(item => item.id));
const benchmarks = ids('benchmarks.json'), models = ids('models.json');
checkMeasureTables(current, benchmarks, models);
const prior = current[vibricsId];
if (!prior?.length) throw new Error('Missing Vibrics paper tables');
const additions = vibricsTables(readFileSync(page, 'utf8'), readFileSync(data, 'utf8'), retrieved, prior);
const result = { [vibricsId]: additions };
checkMeasureTables(result, benchmarks, models);
if (readFileSync(tableFile, 'utf8') !== input) throw new Error('Measure tables changed during the review');
process.stdout.write(JSON.stringify(result, null, 2) + '\n');
