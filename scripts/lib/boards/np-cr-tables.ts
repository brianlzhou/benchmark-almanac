import { fetchText } from '../util.ts';
import { num } from '../html.ts';

export function stripMd(s: string): string {
  return s
    .replace(/<img[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&ndash;|&mdash;/gi, '-')
    .replace(/[*_`~🥇🥈🥉🏅️‡†]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseMdTables(md: string): string[][][] {
  const tables: string[][][] = [];
  const lines = md.split(/\r?\n/);
  let cur: string[][] = [];
  const flush = () => {
    if (cur.length >= 2) tables.push(cur);
    cur = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (line.includes('|') && line.split('|').length >= 3) {
      const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(stripMd);
      if (cells.every((c) => /^:?-+:?$/.test(c) || c === '')) continue;
      cur.push(cells);
    } else {
      flush();
    }
  }
  flush();
  return tables;
}

export function parseHtmlTables(html: string): string[][][] {
  const tables: string[][][] = [];
  for (const m of html.matchAll(/<table[\s\S]*?<\/table>/gi)) {
    const rows: string[][] = [];
    for (const tr of m[0].matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
      const cells = [...tr[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => stripMd(c[1]));
      if (cells.length) rows.push(cells);
    }
    if (rows.length >= 2) tables.push(rows);
  }
  return tables;
}

export function leadNum(s: string | undefined): number | undefined {
  if (!s) return undefined;
  return num(s.split(/±|\\pm/)[0]);
}

const UNDATED_MULTI_SNAPSHOT = /^(?:GPT-4o(?:-mini|-latest|\s+Audio|\s+API)?|GPT-4(?:-Turbo|V)?|GPT-3\.5(?:-Turbo)?|ChatGPT|Gemini[\s-]*1\.5[\s-]*(?:Pro|Flash)|GeminiPro-1\.5|Gemini[\s-]*2\.0[\s-]*Flash|Gemini[\s-]*2\.5[\s-]*(?:Pro|Flash(?:-Lite)?)|Claude[\s-]*3\.5[\s-]*Sonnet(?:\s+API)?|DeepSeek[\s-]*(?:V3|R1)|Kimi[\s-]*K2|Mistral[\s-]*Large[\s-]*2|Mistral[\s-]*7B[\s-]*Instruct|Qwen[\s-]*3|Qwen[\s-]*2\.5|Llama[\s-]*4)$/i;

export function guardUndated(name: string): string {
  const s = name.replace(/\s+/g, ' ').trim();
  if (UNDATED_MULTI_SNAPSHOT.test(s)) return `${s} (snapshot unspecified)`;
  return s;
}

export { fetchText, num };
