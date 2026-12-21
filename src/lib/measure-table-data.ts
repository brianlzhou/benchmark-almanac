// Parse the archive once when the server module loads. No browser script needs the other benchmarks.
import { indexParticipants } from './measure-participants.ts';
import raw from '../../data/measure-tables.json?raw';
import type { MeasureTable, MeasureTables } from './measure-tables.ts';

const tables: MeasureTables = JSON.parse(raw);
export function measureTablesFor(id: string): MeasureTable[] {
  return Object.hasOwn(tables, id) ? tables[id] : [];
}

let participants: ReturnType<typeof indexParticipants> | undefined;
export function studiesFor(kind: keyof ReturnType<typeof indexParticipants>, id: string) {
  participants ??= indexParticipants(tables);
  return participants[kind].get(id) ?? [];
}
