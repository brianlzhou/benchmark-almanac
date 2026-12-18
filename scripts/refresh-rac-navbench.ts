// Refresh only the reviewed RAC-Nav tables after they have been seeded.
// Running without --write validates the read without touching the data file.
import { readFileSync, renameSync, writeFileSync, unlinkSync, statSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dataPath, readJson, today } from './lib/util.ts';
import { refreshBoardTables } from './lib/board-tables.ts';
import { fetchRacNavTables } from './lib/boards/rac-navbench.ts';

const args = process.argv.slice(2);
if (args.length > 1 || args.some((a) => !['--write', '--dry'].includes(a)))
  throw new Error('Use --dry or --write');
const ids = (path: string) => new Set(readJson<{ id: string }[]>(dataPath(path)).map((x) => x.id));
const file = dataPath('measure-tables.json');
const before = readFileSync(file, 'utf8');
const fresh = await fetchRacNavTables(today());
const next = refreshBoardTables(before, fresh, ids('benchmarks.json'), ids('models.json'));
const counts = fresh['rac-navbench'];
console.log(
  'RAC-NavBench',
  counts.length,
  'tables',
  counts.reduce((sum, t) => sum + t.rows.length, 0),
  'rows',
  before === next ? 'unchanged' : 'changed',
);
if (before !== next && args[0] === '--write') {
  const tmp = file + '.' + randomUUID() + '.tmp';
  writeFileSync(tmp, next, { flag: 'wx', mode: statSync(file).mode });
  try {
    if (readFileSync(file, 'utf8') !== before) throw new Error('Measure tables changed during refresh');
    renameSync(tmp, file);
  } catch (error) {
    unlinkSync(tmp);
    throw error;
  }
}
