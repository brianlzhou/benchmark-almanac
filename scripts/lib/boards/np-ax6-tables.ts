import { fetchText } from '../util.ts';
import { num } from '../html.ts';

export function round(v: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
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
      const grid: string[][] = [];
      const trs = [...tm[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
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
      const rows = grid.map((r) => r.map((x) => x ?? '')).filter((r) => r.some(Boolean));
      if (rows.length >= 2) out.push({ caption, rows });
    }
  }
  return out;
}

export function firstNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/,/g, '').replace(/\b0\s+(\d)/g, '$1').trim();
  const m = cleaned.match(/-?\d+(?:\.\d+)?/);
  return m ? num(m[0]) : undefined;
}

export function guardSnapshot(name: string): string {
  const s = name
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[†‡⋆∗*]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (/^GPT[- ]?4o$/i.test(s)) return 'GPT-4o (snapshot unspecified)';
  if (/^GPT[- ]?4o[- ]?latest$/i.test(s)) return 'GPT-4o-latest (snapshot unspecified)';
  if (/^GPT[- ]?4o[- ]?mini$/i.test(s)) return 'GPT-4o-mini (snapshot unspecified)';
  if (/^GPT[- ]?4$/i.test(s)) return 'GPT-4 (snapshot unspecified)';
  if (/^GPT[- ]?4[- ]?Turbo(?:[- ]?Preview)?$/i.test(s)) return 'GPT-4-Turbo (snapshot unspecified)';
  if (/^GPT[- ]?3\.?5[- ]?Turbo$/i.test(s)) return 'GPT-3.5-Turbo (snapshot unspecified)';
  if (/^Claude[- ]?3[.-]5[- ]?Sonnet$/i.test(s)) return 'Claude 3.5 Sonnet (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Pro$/i.test(s)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash$/i.test(s)) return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5[- ]?Flash[- ]?Lite$/i.test(s)) return 'Gemini 2.5 Flash-Lite (snapshot unspecified)';
  if (/^Gemini[- ]?2\.5$/i.test(s)) return 'Gemini 2.5 (snapshot unspecified)';
  if (/^Gemini[- ]?2\.0[- ]?Flash$/i.test(s)) return 'Gemini 2.0 Flash (snapshot unspecified)';
  if (/^Gemini[- ]?1\.5[- ]?Pro$/i.test(s)) return 'Gemini 1.5 Pro (snapshot unspecified)';
  if (/^Gemini[- ]?1\.5[- ]?Flash$/i.test(s)) return 'Gemini 1.5 Flash (snapshot unspecified)';
  if (/^DeepSeek[- ]?V3$/i.test(s)) return 'DeepSeek-V3 (snapshot unspecified)';
  if (/^DeepSeek[- ]?V2\.5$/i.test(s)) return 'DeepSeek-V2.5 (snapshot unspecified)';
  if (/^DeepSeek[- ]?R1$/i.test(s)) return 'DeepSeek-R1 (snapshot unspecified)';
  if (/^Kimi[- ]?K2(?:[- ]?Instruct)?$/i.test(s)) return 'Kimi K2 (snapshot unspecified)';
  if (/^Mistral[- ]?Large[- ]?Latest$/i.test(s)) return 'Mistral-Large-Latest (snapshot unspecified)';
  if (/^Mistral[- ]?Large[- ]?2$/i.test(s)) return 'Mistral Large 2 (snapshot unspecified)';
  if (/^Mistral[- ]?Large$/i.test(s)) return 'Mistral Large (version unspecified)';
  if (/^Mistral[- ]?7B(?:[- ]?Instruct)?$/i.test(s)) return 'Mistral-7B (version unspecified)';
  if (/^Qwen[- ]?Plus$/i.test(s)) return 'Qwen-Plus (snapshot unspecified)';
  if (/^Qwen[- ]?VL[- ]?Max$/i.test(s)) return 'Qwen-VL-Max (snapshot unspecified)';
  if (/^Qwen[- ]?VL[- ]?Plus$/i.test(s)) return 'Qwen-VL-Plus (snapshot unspecified)';
  if (/^Mistral[- ]?Medium$/i.test(s)) return 'Mistral-Medium (version unspecified)';
  if (/^(?:Cohere\s+)?(?:c4ai-)?Command[- ]?R\+$/i.test(s)) return 'Command R+ (snapshot unspecified)';
  if (/^gpt[- ]?realtime[- ]?mini$/i.test(s)) return 'gpt-realtime-mini (snapshot unspecified)';
  if (/^Grok[- ]?2$/i.test(s)) return 'Grok-2 (snapshot unspecified)';
  return s;
}

export function isRefRow(name: string): boolean {
  return /^(?:human|random|majority|oracle|chance|average|avg\.?|mean|overall|total|constant|baseline|proprietar|closed[- ]?source|open[- ]?source|open[- ]?weight|closed[- ]?weight|reasoning\s+models?|chat\s+models?|large\s+open|medium\s+open|small\s+open|frontier|commercial|api\s+models?|model|models|evaluated\s+models?|method|system|—|-+)$/i.test(name.trim());
}

export async function fetchArxivHtml(arxivId: string): Promise<string> {
  return fetchText(`https://arxiv.org/html/${arxivId}`);
}
