import { isDeepStrictEqual } from 'node:util';
import { checkMeasureTables, parseMeasureTables, type MeasureTable, type MeasureTables } from '../../src/lib/measure-tables.ts';

// Replace only the reviewed tables. Other hand-transcribed tables can carry
// significant trailing decimals that a full JSON round trip would lose.
function formatted(table: MeasureTable): string {
  return JSON.stringify(table, null, 2).replace(/^/gm, '    ');
}

export function refreshBoardTables(
  input: string, incoming: MeasureTables, benchmarks: ReadonlySet<string>, models: ReadonlySet<string>,
): string {
  checkMeasureTables(incoming, benchmarks, models);
  const expected = parseMeasureTables(input);
  checkMeasureTables(expected, benchmarks, models);
  if (!Object.keys(incoming).length) throw new Error('No supplementary tables');
  let output = input;
  for (const [id, tables] of Object.entries(incoming)) {
    const current = expected[id];
    for (const table of tables) {
      const at = current?.findIndex(t => t.key === table.key);
      const old = current?.[at];
      if (!old || old.source !== table.source || !isDeepStrictEqual(old.columns, table.columns) ||
          old.retrieved > table.retrieved || old.rows.some(r => !table.rows.some(v =>
            v.label === r.label && v.setting === r.setting && v.model === r.model &&
            v.harnessId === r.harnessId && v.productId === r.productId &&
            isDeepStrictEqual(v.harnessMeasures, r.harnessMeasures) &&
            r.values.every((x, i) => x === null || v.values[i] !== null)))) {
        throw new Error('Review changed scope for ' + id + '/' + table.key);
      }
      if (isDeepStrictEqual(old, table)) continue;
      const previous = formatted(old);
      if (!output.includes(previous)) throw new Error('Check table formatting for ' + id);
      output = output.replace(previous, () => formatted(table));
      current[at] = table;
    }
  }
  if (!isDeepStrictEqual(JSON.parse(output), expected)) throw new Error('Unexpected change outside refreshed tables');
  return output;
}
