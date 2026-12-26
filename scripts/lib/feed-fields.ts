// The field watch: what each board's feed publishes beyond what its importer keeps. The sync hands every body a board
// fetches to observe(), which notes the record fields it sees (JSON keys, CSV columns, table headers). After the board's
// rows are built, review() names the fields of a kind the rows don't store (a cost, a run date, a verified mark) and the
// fields the board didn't publish last time. The sync writes them to data/scores/field-review.json, so a person can go
// through them, wire them into the importer, or mark them reviewed in data/field-decisions.json.
import { parseCsv } from './util.ts';
import { text } from './html.ts';
import type { LeaderboardRow } from '../leaderboards/types.ts';

/** The kinds of fact a field can hold, from the dropped-fields audit of 2026-11-15. The first that matches wins. */
export const KINDS: [string, RegExp][] = [
  ['cost', /\b(cost|price|usd|spend|dollars?)\b/],
  ['tokens', /\b(tokens?)\b/],
  ['uncertainty', /\b(ci|ci95|std|stdev|stderr|se|sem|confidence|interval|lower|upper|margin|moe|variance|bootstrap)\b/],
  ['trials', /\b(attempts?|trials?|runs|seeds?|samples|repeats?|n runs|num runs)\b/],
  ['time, latency or steps', /\b(latency|time|duration|runtime|seconds|secs|steps?|turns?|ttft|throughput|minutes)\b/],
  ['verified', /\b(verified|official|reproduced|validated|certified)\b/],
  ['submitter or agent maker', /\b(submitter|submitted by|organi[sz]ation|org|team|author|affiliation|developer|institution)\b/],
  ['harness or agent', /\b(agent|harness|scaffold|framework)\b/],
  // "open" alone only as the whole field ("open", "is_open"), so a header such as "Muse Spark Open" doesn't match
  ['open weights, license or size', /\b(license|weights|open source|params?|parameters|model size)\b|^(is )?open$/],
  ['run date', /\b(date|submitted|submission date|created|updated|timestamp|evaluated)\b/],
  ['link', /\b(url|link|trajector(y|ies)|logs?|traces?|transcripts?|submission|details|report|artifacts?)\b/],
  ['setting or effort', /\b(effort|reasoning|thinking|mode|temperature|setting|config|shots?|budget)\b/],
];

const words = (f: string) =>
  f
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[\s_./()[\]:-]+/)
    .join(' ')
    .trim();
const LOG_MEASURE = /\blogs? (likelihood|likelihoods|probability|probabilities|prob|probs|odds|loss)\b/;

const DATE_LIKE = /^\d{4}([-/.]\d{1,2}){0,2}([T ]\d|$)|^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/;
const NUMBER_LIKE = /^-?\d+(\.\d+)?$/;

/**
 * The kind of fact a field holds. With a sample value the name is read in the light of what it holds: a field named
 * "time" that holds "2024/1/29" is a run date, and a "team" or "artifact" field that holds a number is a measure, not
 * a submitter or a link (alem's team_total, salart-vqa's scores.artifact_q1).
 */
export const kindOf = (field: string, sample?: unknown): string | undefined => {
  const w = words(field);
  if (/\bmoe (?:active|total) (?:bil|params?)\b/.test(w)) return 'open weights, license or size';
  if (LOG_MEASURE.test(w)) return undefined;
  const s = sample === undefined || sample === null ? '' : String(sample).trim();
  const numeric = NUMBER_LIKE.test(s);
  if (s && DATE_LIKE.test(s) && /\b(time|date|submitted|created|updated|timestamp|evaluated)\b/.test(w)) return 'run date';
  const kind = KINDS.find(([, re]) => re.test(w))?.[0];
  if (!kind) return undefined;
  if (numeric && /\bteam (?:score|total)\b/.test(w) && kind === 'submitter or agent maker') return undefined;
  if (numeric && kind === 'link') return undefined;
  return kind;
};

export interface Seen {
  n: number;
  total: number;
  sample: string;
}

// Keep one denominator per table or JSON array. A body can include a catalogue,
// run records, and per-turn traces for those runs.
type Records = Map<string, Seen>;
type Table = { fields: Records; labels?: string[][] };
let current: Table[] | undefined;

export function begin() {
  current = [];
}

const empty = (x: unknown) => x == null || (Array.isArray(x) && !x.length) ||
  (typeof x === 'string' && /^(?:|-+|–|—|\?+|n\/?a|none|null|nil|tbd|hidden|unknown|not reported|not disclosed)$/i.test(x.trim()));

/** Importers with an explicit tab or JSONL split can identify the record set
 * without the size heuristic used when scanning arbitrary response bodies. */
export function recordSet(set: Record<string, unknown>[]) {
  if (!current) return;
  const fields: Records = new Map();
  for (const r of set) {
    const found = new Set<string>();
    const note = (key: string, v: unknown) => {
      if (!key || key.length > 60 || found.has(key)) return;
      let s = fields.get(key);
      if (!s) fields.set(key, s = { n: 0, total: set.length, sample: '' });
      if (empty(v)) return;
      found.add(key);
      s.n++;
      if (!s.sample) s.sample = String(typeof v === 'object' ? JSON.stringify(v) : v).slice(0, 60);
    };
    for (const [k, v] of Object.entries(r)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        for (const [k2, v2] of Object.entries(v)) note(k + '.' + k2, v2);
      } else note(k, v);
    }
  }
  current?.push({ fields });
}

/** Arrays of records up to five levels into one JSON body. */
function records(v: unknown, depth = 0) {
  if (depth > 5 || !v || typeof v !== 'object') return;
  if (Array.isArray(v)) {
    const objs = v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x));
    if (objs.length >= 3 && objs.length >= v.length / 2) recordSet(objs);
    for (const x of v.slice(0, 50)) records(x, depth + 1);
  } else for (const x of Object.values(v)) records(x, depth + 1);
}

function table(headers: string[][], body: string[][]) {
  if (!body.length) return;
  const fields: Records = new Map();
  for (const row of headers) for (const name of row) {
    if (name && name.length <= 60) fields.set(name, { n: body.length, total: body.length, sample: '' });
  }
  if (fields.size) current?.push({ fields, labels: body });
}

/** A model in a row-header cell is a label. Keep field names only from header rows. */
export function observe(_url: string, body: string) {
  if (!current || typeof body !== 'string' || body.length > 50_000_000) return;
  const t = body.trimStart();
  if (t.startsWith('{') || t.startsWith('[')) {
    try {
      records(JSON.parse(t));
      return;
    } catch {
      // A Markdown file can also start with a bracket.
    }
  }
  const head = t.split('\n', 1)[0] ?? '';
  if (/,/.test(head) && !/[<>{}|]/.test(head) && (/\.(?:csv)(?:[?#]|$)/i.test(_url) || /^[\w"' .-]+,/.test(head))) {
    const set = parseCsv(t);
    if (set.length && Object.keys(set[0]).length > 1) {
      recordSet(set);
      return;
    }
  }
  // Pages often ship HTML examples in a script, along with the rendered table.
  // Only visible table markup can establish a published result column.
  const visible = t.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  for (const block of visible.match(/<table\b[\s\S]*?<\/table>/gi) ?? []) {
    const headers: string[][] = [], bodyRows: string[][] = [];
    const hasHead = /<thead\b/i.test(block);
    const headEnd = block.search(/<\/thead\s*>/i);
    for (const m of block.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = Array.from(m[1].matchAll(/<t([dh])\b[^>]*>([\s\S]*?)<\/t\1>/gi), (c) => text(c[2]));
      if (!cells.length) continue;
      if ((hasHead && m.index < headEnd) || (!bodyRows.length && !/<td\b/i.test(m[1]))) headers.push(cells);
      else bodyRows.push(cells);
    }
    table(headers, bodyRows);
  }
  if (!visible.includes('|')) return;
  const lines = visible.split(/\r?\n/);
  const split = (line: string) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((s) => s.trim());
  for (let i = 1; i < lines.length - 1; i++) {
    if (!lines[i].includes('|') || !lines[i].includes('--') || !lines[i - 1].includes('|')) continue;
    const rule = split(lines[i]);
    if (rule.length < 2 || !rule.every((v) => /^:?-{2,}:?$/.test(v))) continue;
    const headers = split(lines[i - 1]);
    const cells: string[][] = [];
    while (i + 1 < lines.length && lines[i + 1].includes('|')) cells.push(split(lines[++i]));
    table([headers], cells);
  }
}

const key = (s: string) => words(s).replace(/\b(count|value|pct|percent)\b/g, '').replace(/s\b/g, '').replace(/\s+/g, ' ').trim();
const bare = (f: string) => key(words(f).replace(/^(raw|rows?|cells?|metrics?|scores?|stats|data|info|fields|results?) /, ''));
export const storedNames = (rows: LeaderboardRow[]) =>
  new Set(rows.flatMap((r) => Object.keys(r.metrics ?? {}).map(key)).filter(Boolean));


/** The kinds a board's rows store, from the fields the importer filled. */
export function storedKinds(rows: LeaderboardRow[]): Set<string> {
  const out = new Set<string>(['setting or effort']);
  const any = (f: (r: LeaderboardRow) => unknown) => rows.some((r) => !empty(f(r)));
  const metric = (re: RegExp) => rows.some((r) => Object.keys(r.metrics ?? {}).some((k) => re.test(words(k))));
  if (any((r) => r.cost) || metric(/\b(cost|price)\b/)) out.add('cost');
  if (any((r) => r.tokens) || metric(/\btokens?\b/)) out.add('tokens');
  if (any((r) => r.low) || metric(/\b(ci|std|stderr|se|sem|low|high|lower|upper|margin|moe)\b/)) out.add('uncertainty');
  if (any((r) => r.trials) || metric(/\b(pass|runs|trials|samples)\b/)) out.add('trials');
  if (metric(/\b(latency|time|duration|runtime|seconds|steps?|turns?|minutes|hours)\b/)) out.add('time, latency or steps');
  if (any((r) => r.verified)) out.add('verified');
  if (any((r) => r.submitter) || any((r) => r.agentOrg)) out.add('submitter or agent maker');
  if (any((r) => r.harness)) out.add('harness or agent');
  if (any((r) => r.open) || any((r) => r.license) || any((r) => r.params)) out.add('open weights, license or size');
  if (any((r) => r.date)) out.add('run date');
  if (any((r) => r.link)) out.add('link');
  return out;
}

/**
 * Fields whose name matches a kind but that hold no fact about a run, found in the first full sync (2026-11-18):
 * yes/no flags about other fields ("hasAgentName"), notes on the metric ("lower_is_better"), links to a model's or
 * maker's own page ("canonicalUrl", "methodology_url"), and, on a board of bare models, the model's own maker
 * ("organization"), which the model id already implies.
 */
export function noise(field: string, kind: string, stored: Set<string>, sample?: string): boolean {
  const w = words(field);
  if (/(^| )(has|is) /.test(w) && !/(^| )(is )?open$/.test(w)) return true;
  if (/\b(is|higher|lower) better\b/.test(w)) return true;
  if (kind === 'link' && !/\b(trajector(y|ies)|logs?|traces?|transcripts?|artifacts?|submissions?|runs?|results?|eval|evaluation|details|report)\b/.test(w)) return true;
  if (kind === 'run date' && /^(?:model )?release date$/.test(w)) return true;
  if (kind === 'link' && sample && /\bsubmission (id|name|count)\b/.test(w) && !/^https?:/i.test(sample)) return true;
  if (kind === 'submitter or agent maker' && !stored.has('harness or agent') && !/\b(submitter|submitted by|team|author)\b/.test(w)) return true;
  return false;
}

export interface Flag {
  field: string;
  kind: string;
  /** "not stored": the feed has it on most entries and the rows keep nothing of its kind. "new": first seen today. */
  why: 'not stored' | 'new';
  share?: number;
  sample?: string;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Match complete names before trying a model name with a citation or a provider prefix.
 * A rank, run setting or API can come before the model name in a results table.
 */
function matchingTables(sets: Table[], rows: LeaderboardRow[]) {
  const tables = sets.filter((s) => s.labels);
  if (tables.length < 2 || !rows.length) return sets;
  const models = new Set(rows.map((r) => norm(r.model)).filter(Boolean));
  const match = (cell: string) => {
    if (cell.length > 180 || !/[a-z]/i.test(cell)) return false;
    const name = norm(cell);
    if (models.has(name)) return true;
    if (name.length < 4 || models.size > 500) return false;
    for (const m of models) if (m.length >= 4 && (name.includes(m) || m.includes(name))) return true;
    return false;
  };
  const matched = new Set(tables.filter(({ labels }) => {
    let hits = 0;
    for (const row of labels!) {
      if (row.some(match) && ++hits >= Math.min(2, models.size, labels!.length)) return true;
    }
    return false;
  }));
  // A transposed table or a board with translated labels may have no matches.
  // Keep those candidates for review until we can identify the results table.
  return matched.size ? sets.filter((s) => !s.labels || matched.has(s)) : sets;
}

/** Inspect the same tables as review without consuming the active observation. */
export function observedTableHeaders(rows: LeaderboardRow[]): Set<string> | undefined {
  if (!current) return undefined;
  const headers = new Set<string>();
  for (const table of matchingTables(current, rows)) {
    if (table.labels) for (const field of table.fields.keys()) headers.add(field);
  }
  return headers;
}

export function review(rows: LeaderboardRow[], known: string[] | undefined, decided: Set<string>): { fields: string[]; flags: Flag[] } {
  const sets = current ?? [];
  current = undefined;
  const seen = new Map<string, Seen>();
  for (const set of matchingTables(sets, rows)) for (const [field, item] of set.fields) {
    const best = seen.get(field);
    if (!best || item.n * best.total > best.n * item.total ||
        (item.n * best.total === best.n * item.total && item.total > best.total)) seen.set(field, item);
  }
  const stored = storedKinds(rows);
  const names = storedNames(rows);
  const flags: Flag[] = [];
  for (const [field, s] of seen) {
    if (!s.n || decided.has(field) || names.has(bare(field))) continue;
    const kind = kindOf(field, s.sample);
    if (!kind || noise(field, kind, stored, s.sample)) continue;
    const share = s.n / s.total;
    const sample = s.sample ? { sample: s.sample } : {};
    if (!stored.has(kind) && share >= 0.5) flags.push({ field, kind, why: 'not stored', share: Math.round(share * 100) / 100, ...sample });
    else if (known && !known.includes(field) && !stored.has(kind)) flags.push({ field, kind, why: 'new', ...sample });
  }
  return { fields: [...seen.keys()].sort(), flags: flags.sort((a, b) => a.kind.localeCompare(b.kind) || a.field.localeCompare(b.field)) };
}
