import { measureRowAnchor, type MeasureRow, type MeasureTable, type MeasureTables } from './measure-tables.ts';

export interface ParticipantStudy {
  benchmark: string;
  table: MeasureTable;
  entries: { row: MeasureRow; anchor: string }[];
}

type Index = Map<string, ParticipantStudy[]>;

/** Link the publisher's existing wording where possible. The row's explicit ID selects the participant first. */
export function harnessPrefix(setting: string | undefined, harness: { name: string; aliases: string[] } | undefined) {
  if (!setting || !harness) return;
  let prefix = '';
  for (const name of [harness.name, ...harness.aliases]) {
    if (name.length > prefix.length && (setting === name || setting.startsWith(name + ' '))) prefix = name;
  }
  return prefix || undefined;
}

/** Only publisher-confirmed links qualify. A label can describe a model, a product, or a configuration. */
export function indexParticipants(tables: MeasureTables) {
  const model: Index = new Map();
  const product: Index = new Map();
  const harness: Index = new Map();
  for (const [benchmark, studies] of Object.entries(tables)) {
    for (const table of studies) {
      function link(index: Index, id: string, row: MeasureRow, i: number) {
        const list = index.get(id) ?? [];
        const previous = list.at(-1);
        if (previous?.table !== table || previous.benchmark !== benchmark) {
          list.push({ benchmark, table, entries: [] });
        }
        list.at(-1)!.entries.push({ row, anchor: measureRowAnchor(table.key, i) });
        index.set(id, list);
      }
      table.rows.forEach((row, i) => {
        if (row.model) link(model, row.model, row, i);
        if (row.productId) link(product, row.productId, row, i);
        if (row.harnessId) link(harness, row.harnessId, row, i);
      });
    }
  }
  return { model, product, harness };
}
