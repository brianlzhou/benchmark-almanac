// Readers for arXiv paper tables. Serialize these arXiv requests and honor its 15-second crawl delay.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { chartRows } from './transcribed-chart.ts';
import { fetchBytes, fetchText } from '../util.ts';
import { pdfTextFromBytes } from './pdf-text.ts';
import { tables } from '../html.ts';

let pending: Promise<unknown> = Promise.resolve();
let last = 0;
function queued<T>(read: () => Promise<T>): Promise<T> {
  const request = pending.catch(() => {}).then(async () => {
    await new Promise(resolve => setTimeout(resolve, Math.max(0, 15_100 - (Date.now() - last))));
    last = Date.now();
    return read();
  });
  pending = request;
  return request;
}

export function paperHtml(url: string) {
  return queued(() => fetchText(url, {}, 1));
}

export async function paperPdfText(url: string) {
  return pdfTextFromBytes(await queued(() => fetchBytes(url, {}, 1)));
}

export function paperChartRows(url: string, digest: string, rows: LeaderboardRow[]) {
  return queued(() => chartRows(url, digest, rows));
}

export async function paperTables(url: string) {
  return tables(await paperHtml(url));
}

export function numberCell(value: string): number {
  if (!/^-?\d+(?:\.\d+)?$/.test(value.trim())) throw new Error(`Unexpected paper number: ${value}`);
  return Number(value);
}

export const PAPER_TERMS = 'arXiv permits these HTML paths under robots.txt; the paper tables are attributed to their authors.';
