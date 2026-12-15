import { fetchText } from '../util.ts';
import { pdfText } from './pdf-text.ts';

export { pdfText };

export async function fetchFirstOk(urls: string[]): Promise<{ url: string; text: string }> {
  let lastErr: unknown;
  for (const url of urls) {
    try {
      const text = await fetchText(url);
      if (text && text.length > 50) return { url, text };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error(`fetchFirstOk: all ${urls.length} URLs failed`);
}

export function cleanCell(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/`/g, '')
    .replace(/[🥇🥈🥉🏆🔥✨🧠💡🔒🌐⭐⚡♣♦♠♥✓✔✗✘]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseMdTables(md: string): string[][][] {
  const lines = md.split(/\r?\n/);
  const tables: string[][][] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*\|/.test(lines[i])) continue;
    if (i > 0 && /^\s*\|/.test(lines[i - 1])) continue;
    const rows: string[][] = [];
    for (let j = i; j < lines.length && /^\s*\|/.test(lines[j]); j++) {
      const line = lines[j].trim().replace(/^\|/, '').replace(/\|$/, '');
      const cells = line.split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|').trim());
      if (cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$|^$/.test(c))) continue;
      rows.push(cells);
    }
    if (rows.length >= 2) tables.push(rows);
  }
  return tables;
}

export function round(v: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
}

export function sliceBetween(text: string, startRe: RegExp, endRe?: RegExp, maxChars = 25000): string {
  const sm = text.match(startRe);
  if (!sm || sm.index === undefined) throw new Error(`sliceBetween: start pattern not found (${startRe})`);
  const after = text.slice(sm.index);
  if (!endRe) return after.slice(0, maxChars);
  const em = after.slice(sm[0].length).match(endRe);
  if (!em || em.index === undefined) return after.slice(0, maxChars);
  return after.slice(0, sm[0].length + em.index);
}

export interface PdfRow {
  label: string;
  nums: number[];
  raw: string;
}

/**
 * Parse layout-aligned rows from pdftotext -layout output.
 * Extracts lines ending in `minNums..maxNums` numeric tokens (allowing %, +/-, -, –).
 */
export function parsePdfRows(
  section: string,
  opts: {
    minNums?: number;
    maxNums?: number;
    maxLineWidth?: number;
    skipRe?: RegExp;
    stripDashes?: boolean;
  } = {},
): PdfRow[] {
  const minNums = opts.minNums ?? 2;
  const maxNums = opts.maxNums ?? 30;
  const rows: PdfRow[] = [];
  for (const rawLine of section.split(/\r?\n/)) {
    const line = opts.maxLineWidth ? rawLine.slice(0, opts.maxLineWidth) : rawLine;
    const trimmed = line.replace(/[✓✔]/gu, ' ').trimEnd();
    if (!trimmed.trim()) continue;
    // Match leading label + trailing numeric block (numbers including leading-dot decimals, optional %, optional - / – placeholder tokens)
    const m = trimmed.match(
      /^\s*(.{2,75}?)\s{2,}((?:[−–—-]|[-+−]?(?:\d+(?:\.\d+)?|\.\d+)%?)(?:\s+(?:[−–—-]|[-+−]?(?:\d+(?:\.\d+)?|\.\d+)%?))*)\s*$/,
    );
    if (!m) continue;
    const label = cleanCell(
      m[1]
        .replace(/\[\d+(?:,\s*\d+)*\]/g, '')
        .replace(/[∗*†‡§¶]+$/g, '')
        .trim(),
    );
    if (!label || isRefRow(label)) continue;
    if (opts.skipRe && opts.skipRe.test(label)) continue;
    const tokens = m[2].trim().split(/\s+/);
    const nums: number[] = [];
    for (const tok of tokens) {
      if (/^[−–—-]$/.test(tok)) {
        if (!opts.stripDashes) nums.push(Number.NaN);
        continue;
      }
      const v = Number(tok.replace(/%$/, '').replace(/^−/, '-'));
      if (Number.isFinite(v)) nums.push(v);
    }
    const validCount = nums.filter((x) => Number.isFinite(x)).length;
    if (validCount < minNums || nums.length > maxNums) continue;
    rows.push({ label, nums, raw: trimmed });
  }
  return rows;
}

export function firstNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = cleanCell(raw).replace(/,/g, '').replace(/−/g, '-');
  const m = cleaned.match(/-?(?:\d+(?:\.\d+)?|\.\d+)/);
  if (!m) return undefined;
  const v = Number(m[0]);
  return Number.isFinite(v) ? v : undefined;
}

export function guardSnapshot(name: string): string {
  const s = cleanCell(name).replace(/[†‡⋆*§¶]+$/g, '').trim();
  if (/^GPT[- ]?4o$/i.test(s)) return 'GPT-4o (snapshot unspecified)';
  if (/^GPT[- ]?4o[- ]?mini$/i.test(s)) return 'GPT-4o-mini (snapshot unspecified)';
  if (/^GPT[- ]?4$/i.test(s)) return 'GPT-4 (snapshot unspecified)';
  if (/^GPT[- ]?4[- ]?Turbo(?:[- ]?Preview)?$/i.test(s)) return 'GPT-4-Turbo (snapshot unspecified)';
  if (/^GPT[- ]?3\.?5[- ]?Turbo$/i.test(s)) return 'GPT-3.5-Turbo (snapshot unspecified)';
  if (/^Claude[- ]?3[.\-]5[- ]?Sonnet$/i.test(s)) return 'Claude 3.5 Sonnet (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Pro$/i.test(s)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash$/i.test(s)) return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash[- ]?Thinking$/i.test(s)) return 'Gemini 2.5 Flash Thinking (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash[- ]?Lite$/i.test(s)) return 'Gemini 2.5 Flash-Lite (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5$/i.test(s)) return 'Gemini 2.5 (snapshot unspecified)';
  if (/^Gemini[- ]?2(?:\.0)?[- ]?Flash$/i.test(s)) return 'Gemini 2.0 Flash (snapshot unspecified)';
  if (/^Gemini[- ]?2\.0[- ]?Flash[- ]?Thinking[- ]?Exp$/i.test(s)) return 'Gemini 2.0 Flash Thinking Exp (snapshot unspecified)';
  if (/^Gemini[- ]?1\.5[- ]?Pro$/i.test(s)) return 'Gemini 1.5 Pro (snapshot unspecified)';
  if (/^Gemini[- ]?1\.5[- ]?Flash$/i.test(s)) return 'Gemini 1.5 Flash (snapshot unspecified)';
  if (/^DeepSeek[- ]?V3$/i.test(s)) return 'DeepSeek-V3 (snapshot unspecified)';
  if (/^DeepSeek[- ]?V2\.5$/i.test(s)) return 'DeepSeek-V2.5 (snapshot unspecified)';
  if (/^DeepSeek[- ]?R1$/i.test(s)) return 'DeepSeek-R1 (snapshot unspecified)';
  if (/^Grok[- ]?2$/i.test(s)) return 'Grok-2 (snapshot unspecified)';
  if (/^Qwen[- ]?Plus$/i.test(s)) return 'Qwen-Plus (snapshot unspecified)';
  if (/^Kimi[- ]?K2(?:[- ]?Instruct)?$/i.test(s)) return 'Kimi K2 (snapshot unspecified)';
  if (/^Mistral[- ]?Large(?:[- ]?Latest)?$/i.test(s)) return 'Mistral Large (version unspecified)';
  if (/^Mistral[- ]?7B(?:[- ]?Instruct)?$/i.test(s)) return 'Mistral-7B (version unspecified)';
  return s;
}

export function isRefRow(name: string): boolean {
  return /^(?:human|random|majority|oracle|chance|average|avg\.?|mean|overall|total|constant|baseline|direct|ground\s*truth|gt\s+prompt|upper\s+bound|blind\s+llm|socratic\s+model|task\s+avg|proprietar|closed[- ]?source|open[- ]?source|open[- ]?weight|closed[- ]?weight|reasoning\s+models?|chat\s+models?|large\s+open|medium\s+open|small\s+open|frontier|specialized|model|models|—|-+$)/i.test(
    name.trim(),
  );
}
