// Pure helpers for periodically re-checking left-out entries in data/reviewed.json (`rejected`) to see if any
// now clear the almanac's inclusion bar (>= 50 OpenAlex citations, >= 100 GitHub stars, >= 30 Hugging Face
// upvotes, a frontier model/system card mention, or a newly linked paper/leaderboard).
//
// Kept free of disk writes and live network calls so unit tests can exercise every rule deterministically.
import { daysAgo, key } from './util.ts';

export type LeftOutKind =
  | 'unused'
  | 'narrow'
  | 'thin'
  | 'scoring'
  | 'copy'
  | 'dupe'
  | 'training'
  | 'notbench'
  | 'scores'
  | 'other';

export const ALL_KINDS: ReadonlySet<LeftOutKind> = new Set([
  'unused',
  'narrow',
  'thin',
  'scoring',
  'copy',
  'dupe',
  'training',
  'notbench',
  'scores',
  'other',
]);

export const DEFAULT_KINDS: readonly LeftOutKind[] = ['unused', 'scores', 'thin'];
export const DEFAULT_MIN_AGE_DAYS = 30;
export const DEFAULT_THRESHOLDS: Thresholds = {
  openalexCitations: 50,
  githubStars: 100,
  hfUpvotes: 30,
};

export interface Thresholds {
  openalexCitations: number;
  githubStars: number;
  hfUpvotes: number;
}

export interface RejectedEntry {
  name: string;
  url?: string | null;
  reason: string;
  date: string;
}

export interface ExtractedIds {
  arxiv?: string;
  doi?: string;
  acl?: string;
  /** OpenAlex-queryable DOI (direct DOI, 10.48550/arXiv.<id>, or 10.18653/v1/<acl>). */
  openalexDoi?: string;
  githubRepo?: string;
  hfPaper?: string;
  hfDataset?: string;
  hfSpace?: string;
  blockedHost?: string;
  /** True when the rejected row groups multiple benchmarks in one entry (e.g., an awesome-list batch). */
  grouped?: boolean;
}

export interface CardHit {
  cardId: string;
  kind: 'launch' | 'system-card';
  lab: string;
  model: string;
  date: string;
  matchedIn: 'as_written' | 'notes';
}

export interface BenchmarkRef {
  id: string;
  name: string;
  aliases?: string[];
  links?: Record<string, string>;
}

export interface CardRef {
  id: string;
  lab: string;
  model: string;
  date: string;
  notes?: string | null;
  results: { benchmark: string; as_written?: string }[];
}

export interface LocalContext {
  benchByKey: Map<string, string>;
  benchByRepoOrData: Map<string, string>;
  benchByPaper: Map<string, BenchmarkRef[]>;
  cardHitsByKey: Map<string, CardHit[]>;
  cardNotes: { card: CardRef; kind: 'launch' | 'system-card'; textLower: string }[];
}

export interface SignalSnapshot {
  openalexCitations: number | null;
  openalexWorkId: string | null;
  openalexVenue: string | null;
  githubStars: number | null;
  githubArchived: boolean | null;
  githubRepo: string | null;
  hfUpvotes: number | null;
  hfKind: 'paper' | 'dataset' | 'space' | null;
  hfLinkedRepo: string | null;
  cardHits: CardHit[];
  alreadyCatalogedAs: string | null;
  sharedPaperWith: string | null;
  newLink: string | null;
}

export type RecheckVerdict = 'graduate-candidate' | 'already-cataloged' | 'still-below-bar' | 'unverifiable';

export interface RecheckCandidate {
  name: string;
  date: string;
  kind: LeftOutKind;
  url: string | null;
  reason: string;
  ids: ExtractedIds;
  verdict: RecheckVerdict;
  clearedBars: string[];
  signals: SignalSnapshot;
}

export interface CliOptions {
  kinds: Set<LeftOutKind>;
  minAgeDays: number;
  limit: number | undefined;
  dry: boolean;
  offline: boolean;
  out: string;
  thresholds: Thresholds;
  help: boolean;
}

// Mirror of src/lib/left-out.ts fallback rules so entries added after left-out-kinds.json was generated classify cleanly.
const KIND_RULES: [LeftOutKind, RegExp][] = [
  ['dupe', /already (recorded|in the catalog|carries|cataloged|covered)|existing (record|system-card|launch)|duplicat|renamed|copy of|under benchmark id/],
  ['copy', /\bports?\b|adapter|re-?packag|mirror|re-?upload|subset|component of|split of|variant of|tier of|\bmini\b/],
  ['training', /training|reinforcement learning|held-out|reward/],
  ['notbench', /not a (new |reusable |model )?(benchmark|evaluation|test)|not an evaluation|method evaluated|vendor|survey|hobby project|demonstration/],
  ['scores', /no (readable |usable |public )?scores?|names no models|no per-model|paid evaluation/],
  ['thin', /\b(one|two|three|a few|few|single) (elementary )?(prompts?|questions?|items?|tasks?|quer(y|ies))\b|unrelated (prompts|tasks)|without (describing|documenting)|hard to interpret|never explains|no coverage|meaningful overall score|grader works/],
  ['scoring', /substring|judge scores?|grader (accepts|can)|earns? zero|almost every model gets|accepts an answer/],
  ['unused', /stars|upvotes|no outside use|no users|no current model|inclusion test|too new|too small|no reuse/],
  ['narrow', /narrow|specialized|outside general|species|shared task/],
];

// Multi-benchmark harness/registry repos whose top-level stars belong to the umbrella harness, not to a single
// benchmark subdirectory linked inside them.
const UMBRELLA_GITHUB_REPOS = new Set([
  'ukgovernmentbeis/inspect_evals',
  'eleutherai/lm-evaluation-harness',
  'open-compass/opencompass',
  'open-compass/vlmevalkit',
  'stanford-crfm/helm',
  'huggingface/lighteval',
  'evolvinglmms-lab/lmms-eval',
  'allenai/olmes',
  'laude-institute/harbor-datasets',
  'laude-institute/terminal-bench',
  'primeintellect-ai/prime-environments',
  'primeintellect-ai/prime-envs',
  'google/big-bench',
  'openai/evals',
  'evalscope/evalscope',
  'modelscope/evalscope',
]);

// Hosts the almanac never scrapes under site policy / TOS.
const BLOCKED_HOSTS = new Set(['x.com', 'twitter.com', 'mobile.twitter.com', 'artificialanalysis.ai']);

export function classifyKind(entry: Pick<RejectedEntry, 'name' | 'date' | 'reason'>, kindsMap: Record<string, string>): LeftOutKind {
  const mapped = kindsMap[`${entry.name}|${entry.date}`] as LeftOutKind | undefined;
  if (mapped && ALL_KINDS.has(mapped)) return mapped;
  const lower = (entry.reason ?? '').toLowerCase();
  return KIND_RULES.find(([, re]) => re.test(lower))?.[0] ?? 'other';
}

export function filterEligible(
  entries: RejectedEntry[],
  kindsMap: Record<string, string>,
  opts: { kinds: Set<LeftOutKind>; minAgeDays: number; today: string; limit?: number },
): { entry: RejectedEntry; kind: LeftOutKind }[] {
  const baseDate = new Date(`${opts.today}T00:00:00Z`);
  const cutoff = opts.minAgeDays <= 0 ? opts.today : daysAgo(opts.minAgeDays, baseDate);
  const matched = entries
    .map((entry) => ({ entry, kind: classifyKind(entry, kindsMap) }))
    .filter(({ entry, kind }) => opts.kinds.has(kind) && entry.date <= cutoff)
    // Oldest left-out entries first so long-waiting candidates are revisited before fresh ones
    .sort((a, b) => a.entry.date.localeCompare(b.entry.date) || a.entry.name.localeCompare(b.entry.name));
  return opts.limit !== undefined && opts.limit >= 0 ? matched.slice(0, opts.limit) : matched;
}

/** Normalize a URL into a stable identifier key for deduplication against data/benchmarks.json. */
export function linkKey(url: string): string | undefined {
  const u = url.trim().toLowerCase();
  const arxiv = u.match(/arxiv\.org\/(?:abs|pdf|html)\/(\d{4}\.\d{4,5})(?:v\d+)?/)?.[1]
    ?? u.match(/huggingface\.co\/papers\/(\d{4}\.\d{4,5})/)?.[1]
    ?? u.match(/10\.48550\/arxiv\.(\d{4}\.\d{4,5})/)?.[1];
  if (arxiv) return `arxiv:${arxiv}`;
  const acl = u.match(/aclanthology\.org\/([\w.-]+?)(?:\.pdf)?\/?$/)?.[1];
  if (acl) return `acl:${acl}`;
  const gh = u.match(/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?(?:[/#?]|$)/)?.[1];
  if (gh) return `gh:${gh}`;
  const hf = u.match(/huggingface\.co\/(datasets|spaces)\/([\w.-]+\/[\w.-]+)/);
  if (hf) return `hf:${hf[1]}:${hf[2]}`;
  const doi = u.match(/doi\.org\/(10\.\d{4,9}\/[^\s?#]+)/)?.[1];
  if (doi) return `doi:${doi.replace(/[.,;)]+$/, '')}`;
  return undefined;
}

/** Detect grouped multi-benchmark rejection rows (e.g., "Awesome-CUA low-traction benchmarks (A, B, C, ...)"). */
export function isGroupedEntry(name: string): boolean {
  const n = name.trim();
  const paren = n.match(/\(([^)]{20,})\)\s*$/);
  if (paren && paren[1].split(/[,;]\s+/).length >= 3) return true;
  if (n.length > 60 && n.split(/,\s+/).length >= 4) return true;
  return false;
}

/** Extract queryable paper/repo/HF identifiers from a rejected entry's URL (and reason when an arXiv/GitHub link appears there). */
export function extractIds(url: string | null | undefined, reason = '', name = ''): ExtractedIds {
  const out: ExtractedIds = {};
  if (name && isGroupedEntry(name)) {
    out.grouped = true;
    return out;
  }
  const primary = (url ?? '').trim();
  if (primary) {
    try {
      const host = new URL(primary).hostname.replace(/^www\./, '').toLowerCase();
      if (BLOCKED_HOSTS.has(host)) {
        out.blockedHost = host;
        return out;
      }
    } catch {
      // ignore malformed URL
    }
  }

  const urlsToScan = [primary, ...(reason.match(/https?:\/\/[^\s)>,;\]"']+/g) ?? [])].filter(Boolean);
  for (const raw of urlsToScan) {
    const cleanUrl = raw.replace(/[.,;)]+$/, '');
    try {
      const host = new URL(cleanUrl).hostname.replace(/^www\./, '').toLowerCase();
      if (BLOCKED_HOSTS.has(host)) continue;
    } catch {
      continue;
    }

    if (!out.arxiv) {
      const m =
        cleanUrl.match(/arxiv\.org\/(?:abs|pdf|html)\/(\d{4}\.\d{4,5})(?:v\d+)?/i) ??
        cleanUrl.match(/huggingface\.co\/papers\/(\d{4}\.\d{4,5})/i) ??
        cleanUrl.match(/10\.48550\/arxiv\.(\d{4}\.\d{4,5})/i);
      if (m) {
        out.arxiv = m[1];
        out.hfPaper = m[1];
      }
    }

    if (!out.acl) {
      const m = cleanUrl.match(/aclanthology\.org\/([\w.-]+?)(?:\.pdf)?\/?(?:[?#].*)?$/i);
      if (m && !/^(venues|events|people|volumes|sigs)$/i.test(m[1])) out.acl = m[1];
    }

    if (!out.doi) {
      const m =
        cleanUrl.match(/doi\.org\/(10\.\d{4,9}\/[^\s?#]+)/i) ??
        cleanUrl.match(/dl\.acm\.org\/doi\/(?:abs\/|full\/|pdf\/)?(10\.\d{4,9}\/[^\s?#]+)/i);
      if (m) out.doi = m[1].replace(/[.,;)]+$/, '');
    }

    if (!out.githubRepo) {
      const m = cleanUrl.match(/^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(\/[^?#]*)?(?:[?#].*)?$/i);
      if (m) {
        const repoName = m[2].toLowerCase();
        const slug = `${m[1]}/${m[2]}`;
        const subpath = (m[3] ?? '').replace(/\/$/, '');
        // Skip umbrella harness repos, curated awesome-lists, and deep subpaths inside another repo so we
        // never attribute a harness or list's star count to an individual benchmark.
        const isDeepSubpath = /^\/(?:tree|blob)\/[^/]+\/.+/.test(subpath);
        const isAwesomeList = /^awesome[-_]|[-_]awesome$|^benchmarklist$/i.test(repoName);
        if (!UMBRELLA_GITHUB_REPOS.has(slug.toLowerCase()) && !isDeepSubpath && !isAwesomeList) {
          out.githubRepo = slug;
        }
      }
    }

    if (!out.hfDataset) {
      const m = cleanUrl.match(/huggingface\.co\/datasets\/([\w.-]+\/[\w.-]+)/i);
      if (m) out.hfDataset = m[1];
    }

    if (!out.hfSpace) {
      const m = cleanUrl.match(/huggingface\.co\/spaces\/([\w.-]+\/[\w.-]+)/i);
      if (m) out.hfSpace = m[1];
    }
  }

  if (out.doi) out.openalexDoi = out.doi.toLowerCase();
  else if (out.arxiv) out.openalexDoi = `10.48550/arxiv.${out.arxiv}`;
  else if (out.acl) out.openalexDoi = `10.18653/v1/${out.acl.toLowerCase()}`;

  return out;
}

/** Candidate normalized keys for a rejected entry name, including stripped and parenthetical parts. */
function nameVariants(name: string): string[] {
  const out = new Set<string>();
  const add = (s: string) => {
    const k = key(s);
    if (k.length >= 3) out.add(k);
  };
  add(name);
  const paren = name.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (paren) {
    add(paren[1]);
    add(paren[2]);
  }
  return [...out];
}

const STOP_WORDS = new Set(['bench', 'benchmark', 'eval', 'evaluation', 'suite', 'dataset', 'task', 'tasks', 'test', 'sim', 'llm', 'ai', 'model', 'models', 'for', 'and', 'with', 'from', 'the', 'of', 'in', 'on', 'to', 'a', 'an']);

function distinctiveTokens(name: string): Set<string> {
  return new Set(
    name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t)),
  );
}

function sharesBenchmarkIdentity(entryName: string, b: BenchmarkRef): boolean {
  const eKeys = new Set(nameVariants(entryName));
  const bLabels = [b.id, b.name, ...(b.aliases ?? [])];
  for (const label of bLabels) {
    const k = key(label);
    if (eKeys.has(k)) return true;
  }
  const eToks = distinctiveTokens(entryName);
  if (!eToks.size) return false;
  for (const label of bLabels) {
    for (const t of distinctiveTokens(label)) if (eToks.has(t)) return true;
  }
  return false;
}

/** Build zero-network local lookup indices from benchmarks.json, cards.json and system-cards.json. */
export function buildLocalContext(benchmarks: BenchmarkRef[], cards: CardRef[], systemCards: CardRef[]): LocalContext {
  const benchByKey = new Map<string, string>();
  const benchByRepoOrData = new Map<string, string>();
  const benchByPaper = new Map<string, BenchmarkRef[]>();

  for (const b of benchmarks) {
    for (const label of [b.id, b.name, ...(b.aliases ?? [])]) {
      const k = key(label);
      if (k && !benchByKey.has(k)) benchByKey.set(k, b.id);
    }
    for (const [field, u] of Object.entries(b.links ?? {})) {
      const lk = linkKey(u);
      if (!lk) continue;
      if (field === 'repo' || field === 'dataset') {
        if (!benchByRepoOrData.has(lk)) benchByRepoOrData.set(lk, b.id);
      } else if (field === 'paper') {
        const arr = benchByPaper.get(lk) ?? [];
        arr.push(b);
        benchByPaper.set(lk, arr);
      }
    }
  }

  const cardHitsByKey = new Map<string, CardHit[]>();
  const cardNotes: LocalContext['cardNotes'] = [];
  const indexCards = (list: CardRef[], kind: 'launch' | 'system-card') => {
    for (const c of list) {
      for (const r of c.results ?? []) {
        if (!r.as_written) continue;
        const k = key(r.as_written);
        if (!k) continue;
        const hit: CardHit = { cardId: c.id, kind, lab: c.lab, model: c.model, date: c.date, matchedIn: 'as_written' };
        const arr = cardHitsByKey.get(k) ?? [];
        if (!arr.some((x) => x.cardId === hit.cardId)) arr.push(hit);
        cardHitsByKey.set(k, arr);
      }
      if (c.notes && c.notes.trim()) {
        cardNotes.push({ card: c, kind, textLower: c.notes.toLowerCase() });
      }
    }
  };
  indexCards(cards, 'launch');
  indexCards(systemCards, 'system-card');

  return { benchByKey, benchByRepoOrData, benchByPaper, cardHitsByKey, cardNotes };
}

/** Check local benchmarks and frontier model/system cards with zero network calls. */
export function checkLocal(
  entry: Pick<RejectedEntry, 'name' | 'url'>,
  ids: ExtractedIds,
  ctx: LocalContext,
): { alreadyCatalogedAs: string | null; sharedPaperWith: string | null; cardHits: CardHit[] } {
  let alreadyCatalogedAs: string | null = null;
  let sharedPaperWith: string | null = null;

  if (!ids.grouped) {
    for (const k of nameVariants(entry.name)) {
      if (ctx.benchByKey.has(k)) {
        alreadyCatalogedAs = ctx.benchByKey.get(k)!;
        break;
      }
    }
    if (!alreadyCatalogedAs && ids.githubRepo) alreadyCatalogedAs = ctx.benchByRepoOrData.get(`gh:${ids.githubRepo.toLowerCase()}`) ?? null;
    if (!alreadyCatalogedAs && ids.hfDataset) alreadyCatalogedAs = ctx.benchByRepoOrData.get(`hf:datasets:${ids.hfDataset.toLowerCase()}`) ?? null;
    if (!alreadyCatalogedAs && ids.hfSpace) alreadyCatalogedAs = ctx.benchByRepoOrData.get(`hf:spaces:${ids.hfSpace.toLowerCase()}`) ?? null;

    // A paper URL can introduce multiple distinct suites (e.g., a model technical report); only mark
    // already-cataloged on paper match when the benchmark name/alias overlaps too, else note sharedPaperWith.
    if (!alreadyCatalogedAs) {
      const paperKey = ids.arxiv ? `arxiv:${ids.arxiv}` : ids.acl ? `acl:${ids.acl.toLowerCase()}` : ids.doi ? `doi:${ids.doi.toLowerCase()}` : null;
      const paperMatches = paperKey ? (ctx.benchByPaper.get(paperKey) ?? []) : [];
      if (paperMatches.length) {
        const same = paperMatches.find((b) => sharesBenchmarkIdentity(entry.name, b));
        if (same) alreadyCatalogedAs = same.id;
        else sharedPaperWith = paperMatches[0].id;
      }
    }
  }

  const hits: CardHit[] = [];
  const seenCard = new Set<string>();
  const addHit = (h: CardHit) => {
    if (seenCard.has(h.cardId)) return;
    seenCard.add(h.cardId);
    hits.push(h);
  };

  if (!ids.grouped) {
    for (const k of nameVariants(entry.name)) {
      for (const h of ctx.cardHitsByKey.get(k) ?? []) addHit(h);
    }

    // Also check explicit mentions in card notes for distinctive benchmark names (>= 6 chars, single token).
    const trimmed = entry.name.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (trimmed.length >= 6 && trimmed.length <= 40 && !/[\s,]/.test(trimmed)) {
      const escaped = trimmed.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?<![a-z0-9-])${escaped}(?![a-z0-9-])`);
      for (const cn of ctx.cardNotes) {
        if (re.test(cn.textLower)) {
          addHit({ cardId: cn.card.id, kind: cn.kind, lab: cn.card.lab, model: cn.card.model, date: cn.card.date, matchedIn: 'notes' });
        }
      }
    }
  }

  return { alreadyCatalogedAs, sharedPaperWith, cardHits: hits };
}

/** Evaluate collected signals against the almanac's graduation thresholds. */
export function evaluateCandidate(
  entry: RejectedEntry,
  kind: LeftOutKind,
  ids: ExtractedIds,
  signals: SignalSnapshot,
  thresholds: Thresholds = DEFAULT_THRESHOLDS,
): RecheckCandidate {
  if (signals.alreadyCatalogedAs) {
    return {
      name: entry.name,
      date: entry.date,
      kind,
      url: entry.url ?? null,
      reason: entry.reason,
      ids,
      verdict: 'already-cataloged',
      clearedBars: [`already-cataloged:${signals.alreadyCatalogedAs}`],
      signals,
    };
  }

  const clearedBars: string[] = [];
  if (signals.cardHits.length > 0) clearedBars.push(`frontier-model-card (${signals.cardHits.length})`);
  if (signals.openalexCitations !== null && signals.openalexCitations >= thresholds.openalexCitations) {
    clearedBars.push(`openalex-citations>=${thresholds.openalexCitations} (${signals.openalexCitations})`);
  }
  if (signals.githubStars !== null && signals.githubStars >= thresholds.githubStars) {
    clearedBars.push(`github-stars>=${thresholds.githubStars} (${signals.githubStars})`);
  }
  if (signals.hfUpvotes !== null && signals.hfUpvotes >= thresholds.hfUpvotes) {
    clearedBars.push(`hf-upvotes>=${thresholds.hfUpvotes} (${signals.hfUpvotes})`);
  }
  if (signals.newLink) {
    clearedBars.push(`new-paper-or-leaderboard (${signals.newLink})`);
  }

  const hadSignalCheck =
    signals.openalexCitations !== null ||
    signals.githubStars !== null ||
    signals.hfUpvotes !== null ||
    signals.cardHits.length > 0 ||
    signals.newLink !== null;

  const verdict: RecheckVerdict =
    clearedBars.length > 0 ? 'graduate-candidate' : hadSignalCheck ? 'still-below-bar' : 'unverifiable';

  return {
    name: entry.name,
    date: entry.date,
    kind,
    url: entry.url ?? null,
    reason: entry.reason,
    ids,
    verdict,
    clearedBars,
    signals,
  };
}

/** Build a batched GitHub GraphQL query for up to 50 owner/repo slugs. */
export function buildGithubGraphqlQuery(repos: string[]): { query: string; aliasToRepo: Map<string, string> } {
  const aliasToRepo = new Map<string, string>();
  const parts: string[] = [];
  repos.forEach((slug, i) => {
    const slash = slug.indexOf('/');
    if (slash <= 0) return;
    const owner = slug.slice(0, slash);
    const name = slug.slice(slash + 1);
    const alias = `r${i}`;
    aliasToRepo.set(alias, slug);
    parts.push(
      `${alias}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { stargazerCount isArchived homepageUrl }`,
    );
  });
  return { query: `query { ${parts.join(' ')} }`, aliasToRepo };
}

export interface GithubRepoStats {
  stars: number;
  archived: boolean;
  homepageUrl: string | null;
}

/** Parse a GitHub GraphQL response (handles partial `data` when some repos were deleted or renamed). */
export function parseGithubGraphqlResponse(
  aliasToRepo: Map<string, string>,
  payload: { data?: Record<string, { stargazerCount?: number; isArchived?: boolean; homepageUrl?: string | null } | null> },
): Map<string, GithubRepoStats> {
  const out = new Map<string, GithubRepoStats>();
  const data = payload.data ?? {};
  for (const [alias, slug] of aliasToRepo) {
    const row = data[alias];
    if (!row || typeof row.stargazerCount !== 'number') continue;
    out.set(slug.toLowerCase(), {
      stars: row.stargazerCount,
      archived: Boolean(row.isArchived),
      homepageUrl: typeof row.homepageUrl === 'string' && /^https?:\/\//.test(row.homepageUrl) ? row.homepageUrl : null,
    });
  }
  return out;
}

export interface OpenAlexStats {
  citations: number;
  workId: string | null;
  venue: string | null;
}

/** Build batched OpenAlex works API URLs (up to 50 DOIs per call). */
export function buildOpenAlexBatchUrls(dois: string[], batchSize = 50): string[] {
  const unique = [...new Set(dois.map((d) => d.trim().toLowerCase()).filter(Boolean))];
  const urls: string[] = [];
  for (let i = 0; i < unique.length; i += batchSize) {
    const chunk = unique.slice(i, i + batchSize).map((d) => `https://doi.org/${d}`);
    const filter = encodeURIComponent(`doi:${chunk.join('|')}`);
    urls.push(
      `https://api.openalex.org/works?filter=${filter}&per-page=${chunk.length}&select=id,doi,cited_by_count,primary_location`,
    );
  }
  return urls;
}

export interface OpenAlexWorkRow {
  id?: string;
  doi?: string | null;
  cited_by_count?: number;
  primary_location?: { source?: { display_name?: string | null } | null } | null;
}

/** Parse an OpenAlex `results` array into a lowercase DOI -> stats map. */
export function parseOpenAlexBatchResponse(rows: OpenAlexWorkRow[]): Map<string, OpenAlexStats> {
  const out = new Map<string, OpenAlexStats>();
  for (const w of rows) {
    if (!w.doi || typeof w.cited_by_count !== 'number') continue;
    const normDoi = w.doi.replace(/^https?:\/\/doi\.org\//i, '').toLowerCase();
    const existing = out.get(normDoi);
    if (!existing || w.cited_by_count > existing.citations) {
      out.set(normDoi, {
        citations: w.cited_by_count,
        workId: w.id ?? null,
        venue: w.primary_location?.source?.display_name ?? null,
      });
    }
  }
  return out;
}

/** Parse CLI arguments for scripts/recheck-left-out.ts. */
export function parseArgs(argv: string[]): CliOptions {
  const val = (flag: string): string | undefined => {
    const i = argv.indexOf(flag);
    return i >= 0 && i + 1 < argv.length ? argv[i + 1] : undefined;
  };
  const help = argv.includes('--help') || argv.includes('-h');
  const dry = argv.includes('--dry') || argv.includes('--dry-run');
  const offline = argv.includes('--offline');

  const rawKinds = val('--kinds');
  const kinds = new Set<LeftOutKind>();
  if (rawKinds !== undefined) {
    for (const part of rawKinds.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)) {
      if (part === 'all') {
        for (const k of ALL_KINDS) kinds.add(k);
      } else if (ALL_KINDS.has(part as LeftOutKind)) {
        kinds.add(part as LeftOutKind);
      } else {
        throw new Error(`Unknown kind "${part}". Allowed: ${[...ALL_KINDS].join(', ')}, all`);
      }
    }
  } else {
    for (const k of DEFAULT_KINDS) kinds.add(k);
  }

  const rawAge = val('--min-age-days');
  const minAgeDays = rawAge !== undefined ? Number(rawAge) : DEFAULT_MIN_AGE_DAYS;
  if (!Number.isFinite(minAgeDays) || minAgeDays < 0) {
    throw new Error(`Invalid --min-age-days "${rawAge}": expected a non-negative number`);
  }

  const rawLimit = val('--limit');
  let limit: number | undefined;
  if (rawLimit !== undefined) {
    limit = Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 0) {
      throw new Error(`Invalid --limit "${rawLimit}": expected a non-negative integer`);
    }
  }

  const out = val('--out') ?? 'private/recheck-candidates.json';
  const citations = val('--citations') !== undefined ? Number(val('--citations')) : DEFAULT_THRESHOLDS.openalexCitations;
  const stars = val('--stars') !== undefined ? Number(val('--stars')) : DEFAULT_THRESHOLDS.githubStars;
  const hfUpvotes = val('--hf-upvotes') !== undefined ? Number(val('--hf-upvotes')) : DEFAULT_THRESHOLDS.hfUpvotes;
  if (![citations, stars, hfUpvotes].every((n) => Number.isFinite(n) && n > 0)) {
    throw new Error('Threshold flags (--citations, --stars, --hf-upvotes) must be positive numbers');
  }

  return {
    kinds,
    minAgeDays,
    limit,
    dry,
    offline,
    out,
    thresholds: { openalexCitations: citations, githubStars: stars, hfUpvotes },
    help,
  };
}
