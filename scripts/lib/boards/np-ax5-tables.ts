import { fetchText } from '../util.ts';
import { pdfText } from './pdf-text.ts';

export { pdfText };

export function round(v: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
}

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
  throw lastErr ?? new Error(`All candidate URLs failed: ${urls.join(', ')}`);
}

export function cleanCell(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_`~]/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&minus;|−/g, '-')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[†‡⋆∗§¶🥇🥈🥉🏆🔥✨🧠💡🔒🌐⭐⚡]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanLtxCell(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/gi, '')
    .replace(/<span\b[^>]*class="[^"]*\b(?:ltx_note|ltx_phantom)\b[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '')
    .replace(/<cite\b[^>]*>[\s\S]*?<\/cite>/gi, '')
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&minus;|−/g, '-')
    .replace(/&ndash;|&mdash;|–|—/g, '-')
    .replace(/&times;/gi, 'x')
    .replace(/&plusmn;|±/g, '±')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[†‡⋆∗*§¶🥇🥈🥉🏆🔥✨🧠💡🔒🌐⭐⚡]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Extract top-level balanced <table>...</table> blocks from an HTML fragment. */
function extractTopLevelTables(html: string): string[] {
  const tables: string[] = [];
  const tagRe = /<\/?table\b[^>]*>/gi;
  let depth = 0;
  let start = -1;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(html))) {
    const isClose = m[0].startsWith('</');
    if (!isClose) {
      if (depth === 0) start = m.index;
      depth++;
    } else if (depth > 0) {
      depth--;
      if (depth === 0 && start >= 0) {
        tables.push(html.slice(start, m.index + m[0].length));
        start = -1;
      }
    }
  }
  return tables;
}

/** Extract top-level <tr> blocks inside a <table> (ignoring nested inline <table> rows). */
function parseTableGrid(tableHtml: string): string[][] {
  // Replace any nested <table>...</table> inside the outer table with its flattened text
  const inner = tableHtml.replace(/^<table\b[^>]*>/i, '').replace(/<\/table>$/i, '');
  let flat = '';
  const tagRe = /<\/?table\b[^>]*>/gi;
  let depth = 0;
  let lastIdx = 0;
  let nestedStart = -1;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(inner))) {
    const isClose = m[0].startsWith('</');
    if (!isClose) {
      if (depth === 0) {
        flat += inner.slice(lastIdx, m.index);
        nestedStart = m.index;
      }
      depth++;
    } else if (depth > 0) {
      depth--;
      if (depth === 0 && nestedStart >= 0) {
        flat += ' ' + cleanLtxCell(inner.slice(nestedStart, m.index + m[0].length)) + ' ';
        lastIdx = m.index + m[0].length;
        nestedStart = -1;
      }
    }
  }
  flat += inner.slice(lastIdx);

  const grid: string[][] = [];
  const trs = [...flat.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  for (let ri = 0; ri < trs.length; ri++) {
    if (!grid[ri]) grid[ri] = [];
    let ci = 0;
    const cells = [...trs[ri][1].matchAll(/<t[hd]\b([^>]*)>([\s\S]*?)<\/t[hd]>/gi)];
    for (const c of cells) {
      while (grid[ri][ci] !== undefined) ci++;
      const attrs = c[1] ?? '';
      const csM = attrs.match(/\bcolspan\s*=\s*["']?(\d+)/i);
      const rsM = attrs.match(/\browspan\s*=\s*["']?(\d+)/i);
      const cs = Math.max(1, Math.min(20, csM ? Number(csM[1]) : 1));
      const rs = Math.max(1, Math.min(20, rsM ? Number(rsM[1]) : 1));
      const val = cleanLtxCell(c[2] ?? '');
      for (let dr = 0; dr < rs; dr++) {
        if (!grid[ri + dr]) grid[ri + dr] = [];
        for (let dc = 0; dc < cs; dc++) {
          grid[ri + dr][ci + dc] = dr === 0 && dc === 0 ? val : (dc === 0 ? val : '');
        }
      }
      ci += cs;
    }
  }
  return grid.map((r) => r.map((x) => x ?? '')).filter((r) => r.some(Boolean));
}

/** Extract balanced <span ... class="...<cls>...">...</span> blocks at depth 0 inside a fragment. */
function extractTopLevelSpansByClass(html: string, cls: string): { attrs: string; inner: string }[] {
  const out: { attrs: string; inner: string }[] = [];
  const tagRe = /<\/?span\b([^>]*)>/gi;
  const clsRe = new RegExp(`\\b${cls}\\b`);
  let depth = 0;
  let attrs = '';
  let contentStart = -1;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(html))) {
    const isClose = m[0].startsWith('</');
    if (!isClose) {
      if (depth === 0) {
        const a = m[1] ?? '';
        if (clsRe.test(a)) {
          attrs = a;
          contentStart = m.index + m[0].length;
          depth = 1;
        }
      } else {
        depth++;
      }
    } else if (depth > 0) {
      depth--;
      if (depth === 0 && contentStart >= 0) {
        out.push({ attrs, inner: html.slice(contentStart, m.index) });
        contentStart = -1;
      }
    }
  }
  return out;
}

/** Parse a LaTeXML <span class="ltx_tabular"> grid (produced for resizebox/scalebox tables). */
function parseSpanTabularGrid(tabularHtml: string): string[][] {
  const trs = extractTopLevelSpansByClass(tabularHtml, 'ltx_tr');
  const grid: string[][] = [];
  for (let ri = 0; ri < trs.length; ri++) {
    if (!grid[ri]) grid[ri] = [];
    let ci = 0;
    const cells = extractTopLevelSpansByClass(trs[ri].inner, 'ltx_td');
    for (const c of cells) {
      while (grid[ri][ci] !== undefined) ci++;
      const csM = c.attrs.match(/\bltx_colspan_(\d+)\b/);
      const rsM = c.attrs.match(/\bltx_rowspan_(\d+)\b/);
      const cs = Math.max(1, Math.min(20, csM ? Number(csM[1]) : 1));
      const rs = Math.max(1, Math.min(20, rsM ? Number(rsM[1]) : 1));
      const val = cleanLtxCell(c.inner);
      for (let dr = 0; dr < rs; dr++) {
        if (!grid[ri + dr]) grid[ri + dr] = [];
        for (let dc = 0; dc < cs; dc++) {
          grid[ri + dr][ci + dc] = dr === 0 && dc === 0 ? val : (dc === 0 ? val : '');
        }
      }
      ci += cs;
    }
  }
  return grid.map((r) => r.map((x) => x ?? '')).filter((r) => r.some(Boolean));
}

export interface LtxTable {
  caption: string;
  rows: string[][];
}

/** Parse LaTeXML HTML tables with balanced nested-table flattening, span-tabular fallback, and colspan/rowspan expansion. */
export function parseLtxTables(html: string): LtxTable[] {
  const out: LtxTable[] = [];
  const figRe = /<figure\b([^>]*)>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  let anyFig = false;
  while ((fm = figRe.exec(html))) {
    const fAttrs = fm[1] ?? '';
    const fg = fm[2];
    const isTableFig = /\bltx_table\b/.test(fAttrs);
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const caption = capM ? cleanLtxCell(capM[1]) : '';
    if (!isTableFig && !/^Table\b/i.test(caption)) continue;
    anyFig = true;
    const tbls = extractTopLevelTables(fg);
    if (tbls.length) {
      for (const tbl of tbls) {
        const rows = parseTableGrid(tbl);
        if (rows.length >= 2) out.push({ caption, rows });
      }
    } else if (/\bltx_tabular\b/.test(fg)) {
      for (const sp of extractTopLevelSpansByClass(fg, 'ltx_tabular')) {
        const rows = parseSpanTabularGrid(sp.inner);
        if (rows.length >= 2) out.push({ caption, rows });
      }
    }
  }
  if (!anyFig) {
    for (const tbl of extractTopLevelTables(html)) {
      const rows = parseTableGrid(tbl);
      if (rows.length >= 2) out.push({ caption: '', rows });
    }
  }
  return out;
}

export function parseMdTables(md: string): string[][][] {
  const tables: string[][][] = [];
  const lines = md.split(/\r?\n/);
  let cur: string[][] = [];
  const flush = () => {
    if (cur.length >= 2) tables.push(cur);
    cur = [];
  };
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.includes('|') && (trimmed.match(/\|/g) ?? []).length >= 2) {
      const raw = trimmed.replace(/^\|/, '').replace(/\|$/, '');
      const cells = raw.split('|').map((c) => cleanCell(c));
      if (cells.every((c) => /^:?-+:?$/.test(c) || c === '')) continue;
      cur.push(cells);
    } else {
      flush();
    }
  }
  flush();
  return tables;
}

export function sliceBetween(text: string, startRe: RegExp, endRe?: RegExp, maxChars = 25000): string {
  const sm = text.match(startRe);
  if (!sm || sm.index === undefined) return '';
  const tail = text.slice(sm.index);
  if (!endRe) return tail.slice(0, maxChars);
  const em = tail.slice(sm[0].length).match(endRe);
  if (!em || em.index === undefined) return tail.slice(0, maxChars);
  return tail.slice(0, sm[0].length + em.index);
}

export interface PdfRow {
  label: string;
  nums: number[];
  raw: string;
}

export function parsePdfRows(section: string, minNums = 2, maxNums = 30): PdfRow[] {
  const out: PdfRow[] = [];
  for (const line of section.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length < 5) continue;
    const m = trimmed.match(/^(.+?)\s+((?:[-+−]?\d+(?:\.\d+)?%?(?:\s*\([^)]*\))?(?:\s*[±]\s*\d+(?:\.\d+)?)?|\s*[-–—−]\s+)(?:\s+(?:[-+−]?\d+(?:\.\d+)?%?(?:\s*\([^)]*\))?(?:\s*[±]\s*\d+(?:\.\d+)?)?|[-–—−]))+)$/);
    if (!m) continue;
    const label = cleanCell(m[1]).replace(/\s*\([^)]*B\)\s*$/i, '').trim();
    if (!label || /^[\d.\-+%–—\s]+$/.test(label)) continue;
    const tokens = m[2].trim().split(/\s+/);
    const nums: number[] = [];
    let valid = true;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok === '±') {
        i++;
        continue;
      }
      if (/^\([^)]*\)$/.test(tok)) continue;
      if (/^[-–—−]$/.test(tok)) {
        nums.push(Number.NaN);
        continue;
      }
      const nm = tok.match(/^([-+−]?\d+(?:\.\d+)?)%?$/);
      if (!nm) {
        valid = false;
        break;
      }
      nums.push(Number(nm[1].replace(/^−/, '-')));
    }
    if (!valid) continue;
    const finiteCount = nums.filter((x) => Number.isFinite(x)).length;
    if (finiteCount >= minNums && nums.length <= maxNums) {
      out.push({ label, nums, raw: trimmed });
    }
  }
  return out;
}

export function firstNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/,/g, '').replace(/\b0\s+(\d)/g, '$1').trim();
  const m = cleaned.match(/-?(?:\d+(?:\.\d+)?|\.\d+)/);
  if (!m) return undefined;
  const v = Number(m[0]);
  return Number.isFinite(v) ? v : undefined;
}

export function guardSnapshot(name: string): string {
  const s = name
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[†‡⋆∗*]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (/^GPT[- ]?4o$/i.test(s)) return 'GPT-4o (snapshot unspecified)';
  if (/^GPT[- ]?4o[- ]?mini$/i.test(s)) return 'GPT-4o-mini (snapshot unspecified)';
  if (/^GPT[- ]?4$/i.test(s)) return 'GPT-4 (snapshot unspecified)';
  if (/^GPT[- ]?4[- ]?Turbo$/i.test(s)) return 'GPT-4-Turbo (snapshot unspecified)';
  if (/^GPT[- ]?4[- ]?Turbo[- ]?Preview$/i.test(s)) return 'GPT-4-Turbo-Preview (snapshot unspecified)';
  if (/^GPT[- ]?3\.5(?:[- ]?Turbo)?$/i.test(s)) return 'GPT-3.5-Turbo (snapshot unspecified)';
  if (/^Claude[- ]?3\.5[- ]?Sonnet$/i.test(s)) return 'Claude 3.5 Sonnet (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Pro$/i.test(s)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash$/i.test(s)) return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash[- ]?Thinking$/i.test(s)) return 'Gemini 2.5 Flash Thinking (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash[- ]?Lite$/i.test(s)) return 'Gemini 2.5 Flash-Lite (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5$/i.test(s)) return 'Gemini 2.5 (snapshot unspecified)';
  if (/^Gemini[- ]?2(?:\.0)?[- ]?Flash$/i.test(s)) return 'Gemini 2.0 Flash (snapshot unspecified)';
  if (/^Gemini[- ]?2(?:\.0)?[- ]?Flash[- ]?Thinking(?:[- ]?Exp)?$/i.test(s)) return 'Gemini 2.0 Flash Thinking (snapshot unspecified)';
  if (/^Gemini[- ]?1\.5[- ]?Pro$/i.test(s)) return 'Gemini 1.5 Pro (snapshot unspecified)';
  if (/^Gemini[- ]?1\.5[- ]?Flash$/i.test(s)) return 'Gemini 1.5 Flash (snapshot unspecified)';
  if (/^DeepSeek[- ]?V3$/i.test(s)) return 'DeepSeek-V3 (snapshot unspecified)';
  if (/^DeepSeek[- ]?V2\.5$/i.test(s)) return 'DeepSeek-V2.5 (snapshot unspecified)';
  if (/^DeepSeek[- ]?R1$/i.test(s)) return 'DeepSeek-R1 (snapshot unspecified)';
  if (/^Kimi[- ]?K2(?:[- ]?Instruct)?$/i.test(s)) return 'Kimi K2 (snapshot unspecified)';
  if (/^Qwen[- ]?Plus$/i.test(s)) return 'Qwen-Plus (snapshot unspecified)';
  if (/^Qwen[- ]?VL[- ]?Max$/i.test(s)) return 'Qwen-VL-Max (snapshot unspecified)';
  if (/^Qwen[- ]?VL[- ]?Plus$/i.test(s)) return 'Qwen-VL-Plus (snapshot unspecified)';
  if (/^(?:Cohere\s+)?(?:c4ai-)?Command[- ]?R\+$/i.test(s)) return 'Command R+ (snapshot unspecified)';
  if (/^gpt[- ]?realtime[- ]?mini$/i.test(s)) return 'gpt-realtime-mini (snapshot unspecified)';
  if (/^Grok[- ]?2$/i.test(s)) return 'Grok 2 (snapshot unspecified)';
  if (/^Mistral[- ]?Large(?:[- ]?(?:2|Latest))?$/i.test(s)) return 'Mistral Large (version unspecified)';
  if (/^Mistral[- ]?Medium$/i.test(s)) return 'Mistral Medium (version unspecified)';
  if (/^Mistral[- ]?7B(?:[- ]?Instruct)?$/i.test(s)) return 'Mistral-7B (version unspecified)';
  return s;
}

export function isRefRow(name: string): boolean {
  return /^(?:human|random|majority|oracle|chance|average|avg\.?|mean|overall|total|constant|baseline|proprietar|closed[- ]?source|open[- ]?source|open[- ]?weight|closed[- ]?weight|reasoning\s+models?|chat\s+models?|large\s+open|medium\s+open|small\s+open|frontier|commercial|api\s+models?|hosted|model|models|evaluated\s+models?|—|-+$)/i.test(name.trim());
}

export async function fetchArxivHtml(arxivId: string): Promise<string> {
  return fetchText(`https://arxiv.org/html/${arxivId}`);
}

export function cleanText(raw: string | undefined): string {
  return raw ? cleanLtxCell(raw) : '';
}

export function num(raw: string | undefined): number | undefined {
  return firstNum(raw);
}

export function findTable(html: string, captionPattern: RegExp): LtxTable {
  const tables = parseLtxTables(html);
  const found = tables.find((t) => captionPattern.test(t.caption));
  if (!found) throw new Error(`Table matching ${captionPattern} not found`);
  return found;
}
