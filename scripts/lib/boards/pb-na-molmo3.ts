// Shared parser for the Molmo3 benchmark suite published in the AllenAI Molmo3 technical paper PDF.
// Memoizes the single PDF download so syncing all ten Molmo3 boards fetches the paper once per run.
import { pdfText } from './pdf-text.ts';

export const MOLMO3_FEED = 'https://allenai.org/papers/molmo3';
export const MOLMO3_SITE = 'https://allenai.org/blog/molmo3';
export const MOLMO3_TERMS = 'Allen Institute for AI publishes the Molmo3 paper and benchmark suite at https://allenai.org/papers/molmo3.';

export const MOLMO3_ALIASES: Record<string, string> = {
  'Qwen3.8-27B': 'qwen-3-8-27b',
  'Qwen3.5-9B': 'qwen3-5-9b',
  'Qwen3.5-4B': 'qwen3-5-4b',
  'Qwen3.5-27B': 'qwen3-5-27b',
  'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
  'Qwen3-VL-8B-Inst.': 'qwen3-vl-8b-instruct',
  'Qwen3-VL-8B Instruct': 'qwen3-vl-8b-instruct',
  'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
  'Qwen3-VL-4B': 'qwen3-vl-4b-instruct',
  'Qwen3-VL-4B-Inst.': 'qwen3-vl-4b-instruct',
  'Qwen3-VL-4B Instruct': 'qwen3-vl-4b-instruct',
  'Qwen3-VL-4B-Instruct': 'qwen3-vl-4b-instruct',
  'Qwen3-VL-8B Thinking': 'qwen3-vl-8b-thinking',
  'Qwen3-VL-4B Thinking': 'qwen3-vl-4b-thinking',
  'Gemma 4 26B A4B': 'gemma-4-26b-a4b',
  'Gemma 4 12B': 'gemma-4-12b-it',
  'Nemotron Omni 30B-A3B': 'nemotron-3-nano-omni-30b-a3b',
  'Nemo.Omni 30B-A3B': 'nemotron-3-nano-omni-30b-a3b',
  'Molmo2 8B': 'molmo2-8b',
};

let paperPromise: Promise<string> | null = null;

export function molmo3Paper(): Promise<string> {
  if (!paperPromise) paperPromise = pdfText(MOLMO3_FEED);
  return paperPromise;
}

export function molmo3Page(paper: string, captionPrefix: string): string {
  const page = paper.split('\x0c').find((p) => p.includes(captionPrefix));
  if (!page) throw new Error(`Molmo3 page missing for ${captionPrefix}`);
  return page;
}

const SECTION_RE =
  /^(?:Model|API models|API call only|Proprietary|Specialist|Specialists|Specialist models|Open|Open-weight models|Open weights only|Open models|Open VLMs|Fully-Open|Ours|Molmo3|Molmo3 \+ Oracle Calibration|Molmo3 family:.*|Best specialist|Score\b.*)$/;

// Parses a Molmo3 PDF table page where each data row is "<model name> <n numeric/dash tokens>".
export function parseMolmo3Table(
  block: string,
  expectedCols: number,
): { model: string; setting?: string; cells: (number | null)[] }[] {
  const out: { model: string; setting?: string; cells: (number | null)[] }[] = [];
  const numTok = '(?:[−-]\\d+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?|[–-])';
  const rowRe = new RegExp(`^\\s*(.+?)\\s+((?:${numTok}\\s+){${expectedCols - 1}}${numTok})\\s*$`);
  for (const line of block.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || SECTION_RE.test(trimmed)) continue;
    const m = line.match(rowRe);
    if (!m) continue;
    let rawModel = m[1].trim();
    if (SECTION_RE.test(rawModel) || /^Table \d+/.test(rawModel)) continue;
    // Strip inline paper citations like "(Yeh et al., 2026)" from specialist names
    rawModel = rawModel.replace(/\s*\([A-Z][^)]*,\s*\d{4}[a-z]?\)\s*$/, '').trim();
    let setting: string | undefined;
    if (/\s*\(think(?:ing)?\)\s*$/i.test(rawModel)) {
      rawModel = rawModel.replace(/\s*\(think(?:ing)?\)\s*$/i, '').trim();
      setting = 'thinking';
    } else if (/\s*\(calibrated\)\s*$/i.test(rawModel)) {
      rawModel = rawModel.replace(/\s*\(calibrated\)\s*$/i, '').trim();
      setting = 'oracle calibration';
    }
    const cells = m[2]
      .trim()
      .split(/\s+/)
      .map((tok) => {
        if (tok === '–' || tok === '-') return null;
        return Number(tok.replace('−', '-'));
      });
    if (cells.length !== expectedCols || cells.some((v) => v !== null && !Number.isFinite(v))) continue;
    out.push({ model: rawModel, setting, cells });
  }
  return out;
}
