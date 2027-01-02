// Helpers shared by the data scripts. No dependencies: Node 22.23.4 or later runs these files directly.
import { pausedURL } from '../../src/lib/source-pauses.ts';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const dataPath = (...p: string[]) => join(ROOT, 'data', ...p);

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

export function writeJson(path: string, value: unknown) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function foldedName(name: string): string {
  return name
    // compatibility forms become plain ones: subscript and superscript digits ("π₀.₅", "π³"), full-width letters
    .normalize('NFKC')
    .toLowerCase()
    .replace(/π/g, 'pi')
    .replace(/&/g, 'and')
    .replace(/\+/g, 'plus')
    .replace(/τ/g, 'tau')
    .replace(/²/g, '2')
    .replace(/’/g, "'")
    .replace(/(\d)\.0\b/g, '$1')
    .replace(/\b(benchmark|the)\b/g, '');
}

const GREEK: Record<string, string> = {
  α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', ι: 'iota', κ: 'kappa', λ: 'lambda',
  μ: 'mu', ν: 'nu', ξ: 'xi', ο: 'omicron', ρ: 'rho', σ: 'sigma', ς: 'sigma', υ: 'upsilon', φ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega',
};

/** Loose match key: "SWE-bench Verified" and "SWE Bench verified" meet; versions stay apart. */
export function key(name: string): string {
  // A Greek letter is part of the name: μ-Bench and Ψ-Bench are two tests, and both would read "bench" without it.
  return foldedName(name).replace(/[α-ω]/g, (c) => GREEK[c] ?? c).replace(/[^a-z0-9]/g, '');
}

// Model names can mix scripts. Dropping letters from 医大模型2.0 leaves only the version.
export function modelKey(name: string): string {
  // Physical Intelligence publishes both π0.6 and π*0.6. The star names the trained variant.
  const folded = foldedName(name).replace(/^pi\s*[*∗]\s*(?=\d)/, 'pistar');
  // Claude 2.1 and its catalog ID claude-2-1 mean the same version. Claude 21 does not.
  const version = folded.trim().match(/^claude[\s_-]*(\d+)[._-](\d+)$/);
  if (version) return 'claude:' + version[1] + '.' + version[2];
  const compact = folded.replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  if (/\p{L}/u.test(compact)) return compact;
  // An explicitly listed number needs its own punctuation. Marks alone cannot identify a model.
  return /\p{N}/u.test(compact) ? name.normalize('NFKC').trim() : '';
}

export function slug(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/τ/g, 'tau')
    .replace(/²/g, '2')
    .replace(/&/g, ' and ')
    .replace(/\+/g, ' plus ')
    .replace(/['’$]/g, '')
    .replace(/(\d)\.(\d)/g, '$1-$2')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** RFC 4180 CSV: quoted fields, doubled quotes, newlines inside quotes. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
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
  const [head, ...body] = rows.filter((r) => r.length > 1 || r[0] !== '');
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

/** Called with every body fetchText reads. The leaderboard sync's field watch listens here (scripts/lib/feed-fields.ts). */
export const bodyHooks: ((url: string, body: string) => void)[] = [];

/** `timeoutMs` bounds one attempt: 60 seconds by default, longer for a big file (PolicyBench's is 139 MB). */
export async function fetchText(url: string, init: RequestInit = {}, tries = 3, timeoutMs = 60_000): Promise<string> {
  const body = await fetchBody(url, init, tries, timeoutMs, (res) => res.text());
  for (const hook of bodyHooks) hook(url, body);
  return body;
}

/** A binary file, such as Parquet, with fetchText's retries. */
export async function fetchBytes(url: string, init: RequestInit = {}, tries = 3, timeoutMs = 60_000): Promise<ArrayBuffer> {
  return fetchBody(url, init, tries, timeoutMs, (res) => res.arrayBuffer());
}

/**
 * Why a site refused the request, when its CDN says: Cloudflare and Vercel mark the answers of their bot checks. Sites
 * behind them often refuse cloud servers, such as GitHub's, and answer a home connection.
 */
function blockedBy(res: Response): string {
  if (res.headers.get('cf-mitigated') === 'challenge') return ' (a Cloudflare bot check)';
  if (res.headers.get('x-vercel-mitigated')) return ' (a Vercel bot check)';
  if (res.status === 403 && /cloudflare/i.test(res.headers.get('server') ?? '')) return ' (refused by Cloudflare)';
  return '';
}

async function fetchBody<T>(url: string, init: RequestInit, tries: number, timeoutMs: number, read: (res: Response) => Promise<T>): Promise<T> {
  if (pausedURL(url)) throw new Error('Automated reads paused pending permission');
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { 'user-agent': 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)', ...(init.headers ?? {}) },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`${res.status} ${url}`);
      if (!res.ok) throw Object.assign(new Error(`${res.status} ${url}${blockedBy(res)}`), { fatal: true });
      return await read(res);
    } catch (e) {
      // Node says only "fetch failed" when no response came, and keeps the reason (a timeout, a refused or reset
      // connection, a DNS miss) in `cause`
      const cause = (e as { cause?: { code?: string; name?: string } }).cause;
      last =
        e instanceof TypeError && e.message === 'fetch failed' && cause
          ? new Error(`fetch failed (${cause.code ?? cause.name}) ${url}`)
          : (e as { name?: string }).name === 'TimeoutError'
            ? new Error(`no answer in ${timeoutMs / 1000} s from ${url}`)
            : e;
      if ((e as { fatal?: boolean }).fatal) break;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
  throw last;
}

export const fetchJson = async <T>(url: string, init: RequestInit = {}) => JSON.parse(await fetchText(url, init)) as T;

export const today = () => new Date().toISOString().slice(0, 10);

export function daysAgo(n: number, from = new Date()): string {
  const d = new Date(from);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export function githubHeaders(): Record<string, string> {
  const t = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  return { accept: 'application/vnd.github+json', ...(t ? { authorization: `Bearer ${t}` } : {}) };
}
