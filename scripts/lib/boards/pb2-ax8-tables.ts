import { fetchText } from '../util.ts';
import { num } from '../html.ts';

export function round(v: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
}

export function cleanLtxCellKeepMarks(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/gi, '')
    .replace(/<span\b[^>]*class="[^"]*\b(?:ltx_note|ltx_phantom)\b[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '')
    .replace(/<cite\b[^>]*>[\s\S]*?<\/cite>/gi, '')
    .replace(/<sup\b[^>]*>([\s\S]*?)<\/sup>/gi, (_, inner: string) => {
      const m = inner.replace(/<[^>]+>/g, '').trim();
      return /^[†‡⋆∗*§¶]+$/.test(m) ? ` ${m}` : '';
    })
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
    .replace(/[🥇🥈🥉🏆🔥✨🧠💡🔒🌐⭐⚡]/gu, ' ')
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

export interface LtxTable {
  caption: string;
  rows: string[][];
}

function parseTableBody(tableHtml: string, cleaner: (raw: string) => string): string[][] {
  const grid: string[][] = [];
  const trs = [...tableHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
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
      const val = cleaner(c[2] ?? '');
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

export function parseLtxTables(html: string): LtxTable[] {
  const out: LtxTable[] = [];
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = figRe.exec(html))) {
    const fg = fm[1];
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const caption = capM ? cleanLtxCell(capM[1]) : '';
    const tblRe = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
    let tm: RegExpExecArray | null;
    while ((tm = tblRe.exec(fg))) {
      const rows = parseTableBody(tm[1], cleanLtxCell);
      if (rows.length >= 2) out.push({ caption, rows });
    }
  }
  return out;
}

export function parseLtxTablesRaw(html: string): LtxTable[] {
  const out: LtxTable[] = [];
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = figRe.exec(html))) {
    const fg = fm[1];
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const caption = capM ? cleanLtxCell(capM[1]) : '';
    const tblRe = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
    let tm: RegExpExecArray | null;
    while ((tm = tblRe.exec(fg))) {
      const rows = parseTableBody(tm[1], cleanLtxCellKeepMarks);
      if (rows.length >= 2) out.push({ caption, rows });
    }
  }
  return out;
}

export function parseAllHtmlTables(html: string): LtxTable[] {
  const out: LtxTable[] = [];
  const tblRe = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = tblRe.exec(html))) {
    const rows = parseTableBody(tm[1], cleanLtxCell);
    if (rows.length >= 2) out.push({ caption: '', rows });
  }
  return out;
}

function extractSpanByClass(html: string, cls: string): { open: string; inner: string }[] {
  const out: { open: string; inner: string }[] = [];
  const re = new RegExp(`<span\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>`, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    let depth = 1;
    const start = m.index + m[0].length;
    const tagRe = /<\/?span\b[^>]*>/gi;
    tagRe.lastIndex = start;
    let tm: RegExpExecArray | null;
    while ((tm = tagRe.exec(html))) {
      if (tm[0].startsWith('</')) depth--;
      else depth++;
      if (depth === 0) {
        out.push({ open: m[0], inner: html.slice(start, tm.index) });
        re.lastIndex = tm.index + tm[0].length;
        break;
      }
    }
  }
  return out;
}

export function parseLtxSpanTables(html: string): LtxTable[] {
  const out: LtxTable[] = [];
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = figRe.exec(html))) {
    const fg = fm[1];
    if (!/\bltx_tr\b/.test(fg)) continue;
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const caption = capM ? cleanLtxCell(capM[1]) : '';
    const trs = extractSpanByClass(fg, 'ltx_tr');
    const grid: string[][] = [];
    for (let ri = 0; ri < trs.length; ri++) {
      if (!grid[ri]) grid[ri] = [];
      let ci = 0;
      const tds = extractSpanByClass(trs[ri].inner, 'ltx_td');
      for (const td of tds) {
        while (grid[ri][ci] !== undefined) ci++;
        const csM = td.open.match(/ltx_colspan_(\d+)/);
        const rsM = td.open.match(/ltx_rowspan_(\d+)/);
        const cs = Math.max(1, Math.min(20, csM ? Number(csM[1]) : 1));
        const rs = Math.max(1, Math.min(20, rsM ? Number(rsM[1]) : 1));
        const val = cleanLtxCell(td.inner);
        for (let dr = 0; dr < rs; dr++) {
          if (!grid[ri + dr]) grid[ri + dr] = [];
          for (let dc = 0; dc < cs; dc++) {
            grid[ri + dr][ci + dc] = dr === 0 && dc === 0 ? val : (dc === 0 ? val : '');
          }
        }
        ci += cs;
      }
    }
    const rows = grid.map((r) => r.map((x) => x ?? '')).filter((r) => r.some(Boolean));
    if (rows.length >= 2) out.push({ caption, rows });
  }
  return out;
}

export function firstNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/,/g, '').replace(/\b0\s+(\d)/g, '$1').trim();
  const m = cleaned.match(/-?\d+(?:\.\d+)?/);
  return m ? num(m[0]) : undefined;
}

export function guardSnapshot(name: string, opts?: { postAug2026?: boolean }): string {
  const s = name
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[†‡⋆∗*§¶]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const base = s
    .replace(/^(?:openai|anthropic|google|deepseek-ai|deepseek|mistralai|qwen|moonshotai|cohere|x-ai|xai)\//i, '')
    .replace(/^(?:OpenAI|Anthropic|Google|Cohere|xAI)\s+/i, '')
    .trim();
  if (/^(?:Chat)?GPT[- ]?4o(?:[- ]?latest)?$/i.test(base)) {
    return /latest/i.test(base) ? 'GPT-4o-latest (snapshot unspecified)' : 'GPT-4o (snapshot unspecified)';
  }
  if (/^GPT[- ]?4o[- ]?mini(?:[- ]?latest)?$/i.test(base)) return 'GPT-4o-mini (snapshot unspecified)';
  if (/^GPT[- ]?4$/i.test(base)) return 'GPT-4 (snapshot unspecified)';
  if (/^GPT[- ]?4[- ]?Turbo(?:[- ]?(?:Preview|Latest))?$/i.test(base)) return 'GPT-4-Turbo (snapshot unspecified)';
  if (/^GPT[- ]?3\.?5(?:[- ]?Turbo(?:[- ]?Latest)?)?$/i.test(base)) return 'GPT-3.5-Turbo (snapshot unspecified)';
  if (/^gpt[- ]?realtime[- ]?mini$/i.test(base)) return 'gpt-realtime-mini (snapshot unspecified)';
  if (/^Claude[- ]?3[.-]5[- ]?Sonnet(?:[- ]?Latest)?$/i.test(base)) return 'Claude 3.5 Sonnet (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Pro(?:[- ]?(?:Preview|Exp|Experimental|Latest))?$/i.test(base)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash(?:[- ]?(?:Preview|Exp|Experimental|Latest))?$/i.test(base)) return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash[- ]?Thinking$/i.test(base)) return 'Gemini 2.5 Flash Thinking (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash[- ]?Lite(?:[- ]?(?:Preview|Latest))?$/i.test(base)) return 'Gemini 2.5 Flash-Lite (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5$/i.test(base)) return 'Gemini 2.5 (snapshot unspecified)';
  if (/^Gemini[- ]?2(?:\.0)?[- ]?Flash(?:[- ]?(?:Exp|Experimental|Latest))?$/i.test(base)) return 'Gemini 2.0 Flash (snapshot unspecified)';
  if (/^Gemini[- ]?2(?:\.0)?[- ]?Flash[- ]?Thinking(?:[- ]?Exp)?$/i.test(base)) return 'Gemini 2.0 Flash Thinking (snapshot unspecified)';
  if (/^Gemini[- ]?1\.5[- ]?Pro(?:[- ]?Latest)?$/i.test(base)) return 'Gemini 1.5 Pro (snapshot unspecified)';
  if (/^Gemini[- ]?1\.5[- ]?Flash(?:[- ]?Latest)?$/i.test(base)) return 'Gemini 1.5 Flash (snapshot unspecified)';
  if (/^DeepSeek[- ]?V3(?:[- ]?Latest)?$/i.test(base)) return 'DeepSeek-V3 (snapshot unspecified)';
  if (/^DeepSeek[- ]?V2\.5$/i.test(base)) return 'DeepSeek-V2.5 (snapshot unspecified)';
  if (/^DeepSeek[- ]?R1(?:[- ]?Latest)?$/i.test(base)) return 'DeepSeek-R1 (snapshot unspecified)';
  if (opts?.postAug2026 && /^DeepSeek[- ]?V4[- ]?Pro$/i.test(base)) return 'DeepSeek-V4-Pro (snapshot unspecified)';
  if (opts?.postAug2026 && /^DeepSeek[- ]?V4[- ]?Flash$/i.test(base)) return 'DeepSeek-V4-Flash (snapshot unspecified)';
  if (/^Kimi[- ]?K2(?:[- ]?Instruct)?$/i.test(base)) return 'Kimi K2 (snapshot unspecified)';
  if (/^Mistral[- ]?Large[- ]?Latest$/i.test(base)) return 'Mistral-Large-Latest (snapshot unspecified)';
  if (/^Mistral[- ]?Large[- ]?2$/i.test(base)) return 'Mistral Large 2 (snapshot unspecified)';
  if (/^Mistral[- ]?Large$/i.test(base)) return 'Mistral Large (version unspecified)';
  if (/^Mistral[- ]?7B(?:[- ]?Instruct)?$/i.test(base)) return 'Mistral-7B (version unspecified)';
  if (/^Mistral[- ]?Medium(?:[- ]?Latest)?$/i.test(base)) return 'Mistral-Medium (version unspecified)';
  if (/^Qwen[- ]?Plus(?:[- ]?Latest)?$/i.test(base)) return 'Qwen-Plus (snapshot unspecified)';
  if (/^Qwen[- ]?Turbo(?:[- ]?Latest)?$/i.test(base)) return 'Qwen-Turbo (snapshot unspecified)';
  if (/^Qwen[- ]?VL[- ]?Max(?:[- ]?Latest)?$/i.test(base)) return 'Qwen-VL-Max (snapshot unspecified)';
  if (/^Qwen[- ]?VL[- ]?Plus(?:[- ]?Latest)?$/i.test(base)) return 'Qwen-VL-Plus (snapshot unspecified)';
  if (/^Qwen[- ]?Image$/i.test(base)) return 'Qwen-Image (snapshot unspecified)';
  if (/^Qwen[- ]?Image[- ]?Edit$/i.test(base)) return 'Qwen-Image-Edit (snapshot unspecified)';
  if (/^(?:c4ai-)?Command[- ]?R\+$/i.test(base)) return 'Command R+ (snapshot unspecified)';
  if (/^(?:c4ai-)?Command[- ]?R$/i.test(base)) return 'Command R (snapshot unspecified)';
  if (/^Grok[- ]?2(?:[- ]?Latest)?$/i.test(base)) return 'Grok-2 (snapshot unspecified)';
  if (/^Solar[- ]?Pro[- ]?3$/i.test(base)) return 'Solar Pro 3 (snapshot unspecified)';
  if (/^Seed[- ]?2\.0[- ]?Lite$/i.test(base)) return 'Seed2.0 Lite (snapshot unspecified)';
  const q3vl = base.match(/^Qwen3[- ]?VL[- ]?(2B|4B|8B|32B|30B[- ]?A3B|235B[- ]?A22B)$/i);
  if (q3vl) return `Qwen3-VL-${q3vl[1].toUpperCase().replace(/\s+/g, '-')} (variant unspecified)`;
  return s;
}

export function isRefRow(name: string): boolean {
  return /^(?:human|random|majority|oracle|chance|average|avg\.?|mean|overall|total|constant|baseline|proprietar|closed[- ]?source|open[- ]?source|open[- ]?weight|closed[- ]?weight|reasoning\s+models?|chat\s+models?|large\s+open|medium\s+open|small\s+open|frontier|commercial|api\s+models?|model|models|evaluated\s+models?|method|system|—|-+)$/i.test(
    name.trim(),
  );
}

export async function fetchArxivHtml(arxivId: string): Promise<string> {
  return fetchText(`https://arxiv.org/html/${arxivId}`);
}
