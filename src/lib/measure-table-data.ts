// Parse the archive once when the server module loads. No browser script needs the other benchmarks.
import raw from '../../data/measure-tables.json?raw';
import type { MeasureTable, MeasureTables } from './measure-tables.ts';

const tables: MeasureTables = JSON.parse(raw);
export function measureTablesFor(id: string): MeasureTable[] {
  return Object.hasOwn(tables, id) ? tables[id] : [];
}
