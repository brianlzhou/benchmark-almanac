// Shared Markdown table reader for sebastianruder/NLP-progress benchmark tables on GitHub.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';

export const NLP_PROGRESS_BASE = 'https://raw.githubusercontent.com/sebastianruder/NLP-progress/master/english/';
export const NLP_PROGRESS_URL = 'https://github.com/sebastianruder/NLP-progress';
export const NLP_PROGRESS_TERMS = 'Public MIT-licensed community benchmark tables maintained in sebastianruder/NLP-progress on GitHub.';

export interface NlpProgressRow {
  cells: string[];
  link?: string;
}

function cleanCell(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstUrl(raw: string): string | undefined {
  const m = raw.match(/\]\((https?:\/\/[^)\s]+)\)/);
  return m?.[1];
}

export function parseParamsBillions(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const s = raw.replace(/,/g, '').trim();
  const m = s.match(/([0-9]+(?:\.[0-9]+)?)\s*([BMK])\b/i);
  if (!m) return undefined;
  const val = Number(m[1]);
  if (!Number.isFinite(val) || val <= 0) return undefined;
  const unit = m[2].toUpperCase();
  if (unit === 'B') return Number(val.toFixed(4));
  if (unit === 'M') return Number((val / 1000).toFixed(4));
  return Number((val / 1e6).toFixed(6));
}

export function parseFirstNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/,/g, '').replace(/%/g, '').trim();
  const m = cleaned.match(/^-?\d+(?:\.\d+)?/);
  if (!m) return undefined;
  const v = Number(m[0]);
  return Number.isFinite(v) ? v : undefined;
}

export function cleanModelLabel(raw: string): string {
  return raw
    .replace(/[♦†‡*]+/g, '')
    .replace(/\s+(?:arxiv\s+preprint|under\s+review|preprint|ensemble)\s*$/gi, '')
    .replace(/\s*\([^)]*\b(?:19|20)\d{2}[a-z]?\)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Extract the Markdown table rows under `heading` (and optional `afterText` marker inside that section). */
export async function nlpProgressTable(
  file: string,
  heading: string,
  afterText?: string,
): Promise<NlpProgressRow[]> {
  const md = await fetchText(NLP_PROGRESS_BASE + file);
  const start = md.indexOf(heading);
  if (start === -1) throw new Error(`Missing heading "${heading}" in ${file}`);
  let slice = md.slice(start + heading.length);
  const nextHeading = slice.search(/\n#{1,3}\s+/);
  if (nextHeading !== -1) slice = slice.slice(0, nextHeading);
  if (afterText) {
    const sub = slice.indexOf(afterText);
    if (sub === -1) throw new Error(`Missing marker "${afterText}" under "${heading}" in ${file}`);
    slice = slice.slice(sub + afterText.length);
  }
  const lines = slice.split('\n');
  const tableLines: string[] = [];
  let inTable = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('|')) {
      inTable = true;
      tableLines.push(trimmed);
    } else if (inTable) {
      break;
    }
  }
  if (tableLines.length < 3) throw new Error(`Table missing under "${heading}" in ${file}`);

  const rows: NlpProgressRow[] = [];
  for (const line of tableLines.slice(2)) {
    const body = line.replace(/^\|/, '').replace(/\|$/, '');
    const parts = body.split('|');
    if (parts.length < 2) continue;
    const cells = parts.map(cleanCell);
    const link = parts.map(firstUrl).find(Boolean);
    if (cells[0]) rows.push({ cells, link });
  }
  return rows;
}

export function dedupeRows(rows: LeaderboardRow[]): LeaderboardRow[] {
  const seen = new Set<string>();
  const out: LeaderboardRow[] = [];
  for (const r of rows) {
    const key = `${r.model.toLowerCase()}||${(r.setting || '').toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}
