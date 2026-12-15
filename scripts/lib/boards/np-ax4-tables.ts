import { fetchText } from '../util.ts';
import { num } from '../html.ts';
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

export interface LtxTable {
  caption: string;
  rows: string[][];
}

/** Parse LaTeXML HTML tables with balanced nested-table flattening and colspan/rowspan expansion. */
export function parseLtxTables(html: string): LtxTable[] {
  const out: LtxTable[] = [];
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  let anyFig = false;
  while ((fm = figRe.exec(html))) {
    anyFig = true;
    const fg = fm[1];
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const caption = capM ? cleanLtxCell(capM[1]) : '';
    for (const tbl of extractTopLevelTables(fg)) {
      const rows = parseTableGrid(tbl);
      if (rows.length >= 2) out.push({ caption, rows });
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

/** Extract all non-equation top-level <table> blocks (including those outside or inside nested <figure> elements). */
export function parseAllTables(html: string): LtxTable[] {
  const out: LtxTable[] = [];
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
        const end = m.index + m[0].length;
        const block = html.slice(start, end);
        const cls = (block.match(/^<table\b[^>]*class="([^"]*)"/i) ?? [])[1] ?? '';
        if (!/\bltx_equation/.test(cls)) {
          const rows = parseTableGrid(block);
          if (rows.length >= 2) {
            const before = html.slice(Math.max(0, start - 2000), start);
            const after = html.slice(end, Math.min(html.length, end + 2000));
            const capBefore = (before.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/gi) ?? []).pop() ?? '';
            const capAfter = (after.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i) ?? [])[1] ?? '';
            out.push({ caption: cleanLtxCell(capBefore || capAfter), rows });
          }
        }
        start = -1;
      }
    }
  }
  return out;
}

function extractBalancedSpan(html: string, openStart: number): { block: string; end: number } | null {
  const re = /<\/?span\b[^>]*>/gi;
  re.lastIndex = openStart;
  let depth = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[0].startsWith('</')) depth--;
    else depth++;
    if (depth === 0) {
      const end = m.index + m[0].length;
      return { block: html.slice(openStart, end), end };
    }
  }
  return null;
}

/** Parse LaTeXML resizebox/scalebox tables rendered as <span class="ltx_tabular">. */
export function parseSpanTables(html: string): LtxTable[] {
  const out: LtxTable[] = [];
  const tabRe = /<span\b[^>]*class="[^"]*\bltx_tabular\b[^"]*"[^>]*>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = tabRe.exec(html))) {
    const outer = extractBalancedSpan(html, tm.index);
    if (!outer) break;
    const rows: string[][] = [];
    const trRe = /<span\b[^>]*class="[^"]*\bltx_tr\b[^"]*"[^>]*>/gi;
    let rm: RegExpExecArray | null;
    while ((rm = trRe.exec(outer.block))) {
      const tr = extractBalancedSpan(outer.block, rm.index);
      if (!tr) break;
      const cells: string[] = [];
      const tdRe = /<span\b[^>]*class="[^"]*\bltx_t[hd]\b[^"]*"[^>]*>/gi;
      let cm: RegExpExecArray | null;
      while ((cm = tdRe.exec(tr.block))) {
        const td = extractBalancedSpan(tr.block, cm.index);
        if (!td) break;
        cells.push(cleanLtxCell(td.block));
        tdRe.lastIndex = td.end;
      }
      if (cells.some(Boolean)) rows.push(cells);
      trRe.lastIndex = tr.end;
    }
    if (rows.length >= 2) {
      const before = html.slice(Math.max(0, tm.index - 2000), tm.index);
      const after = html.slice(outer.end, Math.min(html.length, outer.end + 2000));
      const capBefore = (before.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/gi) ?? []).pop() ?? '';
      const capAfter = (after.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i) ?? [])[1] ?? '';
      out.push({ caption: cleanLtxCell(capBefore || capAfter), rows });
    }
    tabRe.lastIndex = outer.end;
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
  const cleaned = raw
    .replace(/[\u{1D7CE}-\u{1D7FF}]/gu, (ch) => String((ch.codePointAt(0)! - 0x1d7ce) % 10))
    .replace(/,/g, '')
    .replace(/\b0\s+(\d)/g, '$1')
    .replace(/-\s+(\d|\.)/g, '-$1')
    .trim();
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
  if (/^Kimi[- ]?K2$/i.test(s)) return 'Kimi K2 (snapshot unspecified)';
  if (/^Grok[- ]?2$/i.test(s)) return 'Grok 2 (snapshot unspecified)';
  if (/^Mistral[- ]?Large[- ]?2$/i.test(s)) return 'Mistral Large 2 (snapshot unspecified)';
  if (/^Qwen3[- ]?235B[- ]?A22B[- ]?Thinking$/i.test(s)) return 'Qwen3-235B-A22B-Thinking (snapshot unspecified)';
  if (/^(?:Doubao[- ]?)?Seed[- ]?2(?:\.0)?[- ]?Pro$/i.test(s)) return 'Doubao-Seed-2.0-Pro (snapshot unspecified)';
  if (/^(?:Doubao[- ]?)?Seed[- ]?2(?:\.0)?[- ]?Lite$/i.test(s)) return 'Doubao-Seed-2.0-Lite (snapshot unspecified)';
  if (/^Qwen[- ]?Plus$/i.test(s)) return 'Qwen-Plus (snapshot unspecified)';
  if (/^Mistral[- ]?Large$/i.test(s)) return 'Mistral Large (version unspecified)';
  if (/^Mistral[- ]?7B(?:[- ]?Instruct)?$/i.test(s)) return 'Mistral-7B (version unspecified)';
  return s;
}

export function isRefRow(name: string): boolean {
  return /^(?:human|random|majority|oracle|chance|average|avg\.?|mean|overall|total|constant|baseline|proprietar|closed[- ]?source|open[- ]?source|open[- ]?weight|closed[- ]?weight|reasoning\s+models?|chat\s+models?|large\s+open|medium\s+open|small\s+open|frontier|commercial|api\s+models?|hosted|model|models|evaluated\s+models?|—|-+$)/i.test(name.trim());
}

export async function fetchArxivHtml(arxivId: string): Promise<string> {
  return fetchText(`https://arxiv.org/html/${arxivId}`);
}
