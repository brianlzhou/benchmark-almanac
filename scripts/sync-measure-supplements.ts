// Refresh a reviewed comparison without touching the official board's rows.
// node scripts/sync-measure-supplements.ts --only agents-last-exam [--write]
// Run one source at a time. A different publication date on a dated table or
// changed coverage needs review before adding a new table.
import { readFileSync, writeFileSync } from 'node:fs';
import { dataPath, fetchText, readJson, today } from './lib/util.ts';
import { refreshBoardTables } from './lib/board-tables.ts';
import { makeResolver } from './lib/models.ts';
import { hleKaggleFeed, kaggleHleTable } from './lib/boards/kaggle-hle.ts';
import { cmdId, cmdTables } from './lib/boards/cmdbench.ts';
import { lusorTables } from './lib/boards/lusor.ts';
import { independentTables } from './lib/boards/eee-independent.ts';
import { cliFeed, cliTable } from './lib/boards/ale-cli.ts';
import { oroPage, oroReport, oroTable } from './lib/boards/oro-extra.ts';
import { lumenfallTables } from './lib/boards/lumenfall-arena.ts';
import { escapePage, escapeScript, escapeOutcomes, escapeTables } from './lib/boards/roboescape-fudan.ts';
import { ocr22Feed, ocr22Tables } from './lib/boards/ocrbench-v22.ts';
import { yecoFeed, yecoTables } from './lib/boards/yecodante.ts';
import { sciencePage, valsTable } from './lib/boards/vals-science.ts';

const supported = [cmdId, 'ocrbench-v2-2', 'hle-verified-text-full', 'androidworld', 'agents-last-exam', 'ifbench', 'ifeval', 'ruler', 'smb-bench', 'lumenfall-arena', 'roboescape-fudan', 'terminal-bench-science', 'yecodante'];
const [only, id, write, ...extra] = process.argv.slice(2);
if (only !== '--only' || !supported.includes(id) ||
    (write !== undefined && write !== '--write') || extra.length) {
  throw new Error('Usage: --only ' + supported.join('|') + ' [--write]');
}
const path = dataPath('measure-tables.json');
const input = readFileSync(path, 'utf8');
const retrieved = today();
const catalog = (file: string) => new Set(readJson<{ id: string }[]>(dataPath(file)).map(item => item.id));
const benchmarks = catalog('benchmarks.json'), models = catalog('models.json');
const resolver = makeResolver({});
const resolve = (name: string) => resolver(name)?.id;
const read = (url: string) => fetchText(url, {}, 1);
async function readTables() {
  if (id === 'yecodante') return yecoTables(await fetchText(yecoFeed, { redirect: 'error' }, 1), retrieved, JSON.parse(input)[id]);
  if (id === 'ocrbench-v2-2') return ocr22Tables(await read(ocr22Feed), retrieved, resolve);
  if (id === 'hle-verified-text-full') return [kaggleHleTable(JSON.parse(await read(hleKaggleFeed)), retrieved, resolve)];
  if (id === cmdId) return cmdTables(read, resolve, retrieved, JSON.parse(input)[cmdId]);
  if (id === 'androidworld') return lusorTables(read, retrieved);
  if (id === 'ifbench' || id === 'ifeval' || id === 'ruler') return independentTables(id, retrieved, url => fetchText(url, {}, 3, 20_000));
  if (id === 'lumenfall-arena') return lumenfallTables(retrieved);
  if (id === 'roboescape-fudan') {
    return escapeTables(await read(escapePage), await read(escapeScript), await read(escapeOutcomes), retrieved, resolve);
  }
  if (id === 'agents-last-exam') return [cliTable(await read(cliFeed), retrieved, resolve)];
  if (id === 'smb-bench') return [oroTable(await read(oroPage), await read(oroReport), retrieved, resolve)];
  return [valsTable(await read(sciencePage), retrieved, resolve)];
}

const tables = await readTables();
const output = refreshBoardTables(input, { [id]: tables }, benchmarks, models);
const changed = output !== input;
if (write && changed) {
  if (readFileSync(path, 'utf8') !== input) throw new Error('Measure tables changed during sync');
  writeFileSync(path, output);
}
const status = !changed ? 'unchanged' : write ? 'updated' : 'would update';
for (const table of tables) console.log(id, table.key, table.rows.length + ' rows, ' + table.columns.length + ' columns, ' + status);
