import { fetchJson, parseCsv } from '../util.ts';

// Undated multi-snapshot frontier models that would otherwise collapse onto a default/latest checkpoint in data/models.json.
const UNSPECIFIED_SNAPSHOT = /^(?:(?:openai|google|anthropic|deepseek|moonshot|mistralai|mistral)\/)?(?:gpt[- ]?4o(?:[- ]?latest)?|gpt[- ]?4v?|gpt[- ]?4[- ]?turbo(?:[- ]?preview)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|chatgpt|gemini[- ]?(?:1\.5|2\.0|2\.5)[- ]?(?:pro|flash(?:[- ]?lite)?)|gemini[- ]?2[- ]?flash|claude[- ]?3\.5[- ]?sonnet|claude[- ]?sonnet[- ]?3\.5|deepseek[- ]?(?:v3|r1|chat)|deepseek[- ]?v4[- ]?(?:pro|flash)|kimi[- ]?k2(?:[- ]?instruct)?|mistral[- ]?large[- ]?2|mistral[- ]?7b[- ]?instruct|mistral)$/i;

export function guardSnapshot(model: string): string {
  const clean = model.trim().replace(/\s+/g, ' ');
  return UNSPECIFIED_SNAPSHOT.test(clean) ? `${clean} (snapshot unspecified)` : clean;
}

export const round = (v: number, dp = 4): number => {
  const factor = 10 ** dp;
  return Math.round(v * factor) / factor;
};

export const stripBom = (text: string): string => text.replace(/^\uFEFF/, '');

export function cleanCsv(text: string): Record<string, string>[] {
  return parseCsv(stripBom(text));
}

export function parseCsvGrid(text: string): string[][] {
  const clean = stripBom(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.length > 1 || r[0] !== '');
}

export function encodeHfPath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

export interface HfTreeEntry {
  type: 'file' | 'directory';
  path: string;
  size?: number;
}

export async function listHfDatasetFiles(repo: string, suffix = '.json'): Promise<string[]> {
  const tree = await fetchJson<HfTreeEntry[]>(`https://huggingface.co/api/datasets/${repo}/tree/main?recursive=true`);
  return tree.filter((e) => e.type === 'file' && e.path.endsWith(suffix)).map((e) => e.path).sort();
}

export function stripMdLink(raw: string): { name: string; link?: string } {
  const s = raw.trim();
  const m = s.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
  if (m) return { name: m[1].trim(), link: m[2].trim() };
  return { name: s };
}

export function isoDate(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  const m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  return undefined;
}
