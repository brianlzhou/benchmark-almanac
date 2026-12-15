import { pdfText } from './pdf-text.ts';

export { pdfText };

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
    keepStar?: boolean;
  } = {},
): PdfRow[] {
  const minNums = opts.minNums ?? 2;
  const maxNums = opts.maxNums ?? 30;
  const rows: PdfRow[] = [];
  for (const rawLine of section.split(/\r?\n/)) {
    const line = opts.maxLineWidth ? rawLine.slice(0, opts.maxLineWidth) : rawLine;
    const trimmed = line.replace(/[✓✔]/gu, ' ').trimEnd();
    if (!trimmed.trim()) continue;
    const m = trimmed.match(
      /^\s*(.{2,75}?)\s{2,}((?:[−–—-]|[-+−]?(?:\d+(?:\.\d+)?|\.\d+)%?)(?:\s+(?:[−–—-]|[-+−]?(?:\d+(?:\.\d+)?|\.\d+)%?))*)\s*$/,
    );
    if (!m) continue;
    const rawLabel = m[1].replace(/\[\d+(?:,\s*\d+)*\]/g, '');
    const stripped = opts.keepStar ? rawLabel.replace(/[†‡§¶]+$/g, '') : rawLabel.replace(/[∗*†‡§¶]+$/g, '');
    const label = cleanCell(stripped.trim());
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

export function guardSnapshot(name: string, opts?: { postAug2026?: boolean }): string {
  const s = cleanCell(name).replace(/[†‡⋆∗*§¶]+$/g, '').trim();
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
  if (/^GPT[- ]?Realtime[- ]?mini$/i.test(base)) return 'GPT-Realtime mini (snapshot unspecified)';
  if (/^Claude[- ]?3[.\-]5[- ]?Sonnet(?:[- ]?Latest)?$/i.test(base)) return 'Claude 3.5 Sonnet (snapshot unspecified)';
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
  if (/^Grok[- ]?2(?:[- ]?Latest)?$/i.test(base)) return 'Grok-2 (snapshot unspecified)';
  if (/^Qwen[- ]?Plus(?:[- ]?Latest)?$/i.test(base)) return 'Qwen-Plus (snapshot unspecified)';
  if (/^Qwen[- ]?Turbo(?:[- ]?Latest)?$/i.test(base)) return 'Qwen-Turbo (snapshot unspecified)';
  if (/^Qwen[- ]?VL[- ]?Max(?:[- ]?Latest)?$/i.test(base)) return 'Qwen-VL-Max (snapshot unspecified)';
  if (/^Qwen[- ]?VL[- ]?Plus(?:[- ]?Latest)?$/i.test(base)) return 'Qwen-VL-Plus (snapshot unspecified)';
  if (/^Qwen[- ]?Image$/i.test(base)) return 'Qwen-Image (snapshot unspecified)';
  if (/^Qwen[- ]?Image[- ]?Edit$/i.test(base)) return 'Qwen-Image-Edit (snapshot unspecified)';
  const q3vl = base.match(/^Qwen3[- ]?VL[- ]?(2B|4B|8B|32B|30B[- ]?A3B|235B[- ]?A22B)$/i);
  if (q3vl) return `Qwen3-VL-${q3vl[1].toUpperCase().replace(/\s+/g, '-')} (variant unspecified)`;
  if (/^Mistral[- ]?Medium(?:[- ]?Latest)?$/i.test(base)) return 'Mistral-Medium (version unspecified)';
  if (/^(?:c4ai-)?Command[- ]?R\+$/i.test(base)) return 'Command R+ (snapshot unspecified)';
  if (/^(?:c4ai-)?Command[- ]?R$/i.test(base)) return 'Command R (snapshot unspecified)';
  if (/^Kimi[- ]?K2(?:[- ]?Instruct)?$/i.test(base)) return 'Kimi K2 (snapshot unspecified)';
  if (/^Mistral[- ]?Large(?:[- ]?(?:Latest|2))?$/i.test(base)) return 'Mistral Large (version unspecified)';
  if (/^Mistral[- ]?7B(?:[- ]?Instruct)?$/i.test(base)) return 'Mistral-7B (version unspecified)';
  if (/^Solar[- ]?Pro[- ]?3$/i.test(base)) return 'Solar Pro 3 (snapshot unspecified)';
  if (/^Seed[- ]?2\.0[- ]?Lite$/i.test(base)) return 'Seed2.0 Lite (snapshot unspecified)';
  return s;
}

export function isRefRow(name: string): boolean {
  return /^(?:human|random\b|blind\b|gold\b|majority|oracle|chance|average|avg\.?|mean|overall|total|constant|baseline|direct|ground\s*truth|gt\s+prompt|upper\s+bound|blind\s+llm|socratic\s+model|task\s+avg|proprietar|closed[- ]?source|open[- ]?source|open[- ]?weight|closed[- ]?weight|reasoning\s+models?|chat\s+models?|large\s+open|medium\s+open|small\s+open|frontier|specialized|model|models|—|-+)$/i.test(
    name.trim(),
  );
}
