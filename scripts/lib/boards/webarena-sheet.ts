// WebArena and VisualWebArena link to different tabs of the same workbook.
import { tables, text, type Cell } from '../html.ts';

const book = 'https://docs.google.com/spreadsheets/d/1M801lEpBbKSNwP-vDBkC_pF7LdyGU1f_ufZb_NWNBZQ';
export const sheetFeed = (gid: number) => book + '/htmlview/sheet?headers=true&gid=' + gid;

export function sheetRows(html: string, required: string[]) {
  const sheet = tables(html)[0] ?? [];
  const header = sheet.findIndex(r => r.some(c => c.text === 'Success Rate (%)'));
  const names = sheet[header]?.map(c => c.text) ?? [];
  for (const name of required) {
    if (names.filter(n => n === name).length !== 1) throw new Error('Missing or duplicate WebArena column ' + name);
  }
  // The two subset rows shift their columns. Stop at the section heading before reading any scores.
  const rows: Record<string, Cell>[] = [];
  for (const cells of sheet.slice(header + 1)) {
    if (cells.some(c => /^(?:WebArena Subset|Human Performance)$/i.test(c.text))) break;
    if (cells.some(c => /^Human Baseline$/i.test(c.text)) || cells.slice(1).every(c => !c.text)) continue;
    const row = Object.fromEntries(required.map(name => [name, cells[names.indexOf(name)]]));
    if (required.some(k => !row[k]) || !row.Model.text || !row['Result Source'].text) {
      throw new Error('Incomplete WebArena submission at ' + cells[0].text);
    }
    rows.push(row);
  }
  return rows;
}

export function resultLink(cell: Cell): string | undefined {
  const href = cell.html.match(/href="([^"]+)"/)?.[1];
  if (!href || !/^https?:\/\//.test(href)) return;
  const url = new URL(text(href));
  const link = url.hostname === 'www.google.com' && url.pathname === '/url' ? url.searchParams.get('q') : url.href;
  return link && /^https?:\/\/\S+$/.test(link) ? link : undefined;
}

export function percent(value: string): number {
  if (!/^\d+(?:\.\d+)?%?$/.test(value) || parseFloat(value) > 100) throw new Error('Invalid WebArena score ' + value);
  return parseFloat(value);
}

export function month(value: string): string {
  if (!/^(?:0[1-9]|1[0-2])\/20\d\d$/.test(value)) throw new Error('Invalid WebArena month ' + value);
  return value.slice(3) + '-' + value.slice(0, 2);
}
