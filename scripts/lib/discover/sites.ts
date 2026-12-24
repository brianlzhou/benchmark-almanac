// Sites of the makers the almanac already catalogs: new pages on their sitemaps or feeds that launch a benchmark.
//
// A replay of November 2026 (hide every record released that month, run discovery over the month) found that the
// feeds and registries surfaced only 44 of 282 new benchmarks. 98 of the misses were launched on their makers' own
// sites: METR's Capability Index on metr.org, CursorBench 4.1 on cursor.com, Ramp's SWE-bench 2 on labs.ramp.com.
// Makers that launched one benchmark often launch the next on the same site, so this reader watches every site that
// two or more cataloged records give as their site, leaderboard or blog (about 285 on 2026-11-23).
//
// For each site it reads robots.txt, follows its rules for this reader's user agent (or for every agent), and reads the
// sitemaps robots.txt lists, else /sitemap.xml, else the RSS or Atom feed the home page links. A page is new when its
// lastmod or feed date falls in the run's window. A site with no dates, or one that stamps every page with today's
// date, is compared with the pages it listed in the last run instead (kept as short hashes in the queue's `seen`
// lists), so its first run only records a baseline. Pages whose address or title looks like a benchmark, a leaderboard
// or a post are opened, at most PAGES_PER_SITE per site, one at a time, and a launch the page names becomes a find.
// A page that reports problems in a cataloged benchmark goes to the audit queue (audits.ts), since evaluation
// companies publish audits as blog posts: NeoSigma's review of CoworkerBench, Preference Model's and Tokenless's
// reviews of Terminal-Bench 4.
//
// One run cannot read every site or open every new page. Sites with three or more records are read first, in order,
// and the rest start from a point that moves each run, so no site waits behind the same ones every time. A page
// opened in one run is not opened again while it stays in the window, so the next run's page budget goes to pages
// no run has opened yet.
//
// Left out: code, paper, dataset and social hosts (other readers cover them), news sites and giant docs sites (their
// sitemaps list hundreds of thousands of pages), and sites whose terms forbid automated reading: OpenAI, Anthropic,
// Meta, DeepSeek, Moonshot, Artificial Analysis, Scale and Kaggle.
import { pausedHost } from '../../../src/lib/source-pauses.ts';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readJson, dataPath, key } from '../util.ts';
import { FROM, TODAY, GENERAL, NICHE, KNOWN_ORGS, seen, names, phraseNames, launchNames, stageA, paperName, githubRepo, knownId, type Reader } from './core.ts';
import { noteAudit } from './audits.ts';
import { decode, parseFeed, stripTags } from './text.ts';

export const SKIP_HOSTS =
  /(^|\.)(github\.com|github\.io|githubusercontent\.com|gitlab\.com|huggingface\.co|hf\.co|hf\.space|arxiv\.org|openreview\.net|aclanthology\.org|paperswithcode\.com|semanticscholar\.org|researchgate\.net|doi\.org|zenodo\.org|ieee\.org|acm\.org|springer\.com|nature\.com|science\.org|sciencedirect\.com|wiley\.com|neurips\.cc|mlr\.press|thecvf\.com|ceur-ws\.org|isca-archive\.org|ncbi\.nlm\.nih\.gov|physionet\.org|wikipedia\.org|web\.archive\.org|x\.com|twitter\.com|bsky\.app|linkedin\.com|reddit\.com|youtube\.com|youtu\.be|medium\.com|substack\.com|google\.com|googleapis\.com|notion\.site|vercel\.app|netlify\.app|pages\.dev|chatgpt\.site|streamlit\.app|gradio\.live|modelscope\.cn|codalab\.org|codabench\.org|eval\.ai|bytednsdoc\.com|washingtonpost\.com|nytimes\.com|theverge\.com|techcrunch\.com|wired\.com|reuters\.com|bloomberg\.com|ft\.com|wsj\.com|cnbc\.com|forbes\.com|venturebeat\.com|developer\.android\.com|openai\.com|anthropic\.com|claude\.com|meta\.com|deepseek\.com|moonshot\.ai|moonshot\.cn|kimi\.com|artificialanalysis\.ai|scale\.com|kaggle\.com)$/i;
/** Pages a site lists that are never launches: tags, authors, legal pages, files. */
const SKIP_PATH = /\/(?:tags?|categor(?:y|ies)|authors?|page\/\d+|privacy|terms|legal|careers?|jobs|pricing|login|signup|cart|shop|docs?\/api|changelog|feed|rss|wp-content|cdn-cgi)(?:\/|$)|\.(?:pdf|png|jpe?g|gif|svg|webp|mp4|zip|csv|json|xml)$/i;
/** Non-English localized prefixes and documentation subtrees filtered before MAX_PAGES caps apply. */
export const NON_ENGLISH_PREFIX = /^\/(?:ja|zh|zh-hant|cn|ko|fr|de|es|pt|ru|tr|id|pl|it|nl|vi|th|ar|he|uk|cs|sv)\//i;
export const DOCS_PREFIX = /^\/docs(?:\/|$)/i;
/** Academic and government domains excluded from single-record site expansion. */
const ACADEMIC_HOST = /\.(?:edu|gov|ac\.[a-z]{2,3}|edu\.[a-z]{2,3})$/i;
const MULTI_TLD = /\.(?:co|org|ac|edu|gov|com|net)\.[a-z]{2}$/i;
/** Hub paths fetched as a fallback when a site has neither a sitemap nor an RSS/Atom feed. */
export const HUB_PATHS = ['/', '/research', '/blog', '/benchmarks', '/leaderboard'] as const;
const SITEMAP_CHILDREN = 8;
/** Paths worth opening, best first: a benchmark or leaderboard page, then a post. */
const BENCH_PATH = /bench|eval|leaderboard|arena|gym|exam|index|scorecard|ranking/i;
const POST_PATH = /\/(?:blog|news|research|posts?|p|articles?|updates?|insights|writing|notes|resources|lab|labs|reports?)\//i;
// a replay of a long window raises these (SITES_PAGES_PER_SITE, SITES_PAGES_TOTAL, SITES_BUDGET_MS, SITES_SECONDS) to
// stand for the twice-daily runs it replaces
const PAGES_PER_SITE = Number(process.env.SITES_PAGES_PER_SITE ?? 4);
const PAGES_TOTAL = Number(process.env.SITES_PAGES_TOTAL ?? 160);
const CONCURRENCY = 20;
/** Larger sitemaps list a store or a docs site, not a maker's launches. */
const MAX_BYTES = 3_000_000;
/** Seconds one site may take to list its pages. */
const SITE_SECONDS = 25;
/** An undated site with more pages worth opening than this is skipped: its list would swell the queue file. */
const MAX_UNDATED = 1500;
/** A site that lists more pages than this is read by its dates only. */
const MAX_PAGES = 20_000;
const POSTS_MAP = /post|blog|news|research|page|bench|eval|leaderboard/i;
/** A name that is only a kind of page: "Benchmarks", "AI Eval", "Voice AI Benchmarks", "Arena". */
const GENERIC_NAME = /^(?:(?:the|our|ai|llm|model|agent|agentic|coding|voice|speech|medical|open|public|new|latest)\s+)*(?:benchmarks?|bench|evals?|evaluations?|arena|leaderboards?|rankings?|index|results?)$/i;
/** What a leaderboard page adds after the name: "Financial Coaching Bench Leaderboard and Methodology". */
const PAGE_SUFFIX = /\s+(?:leaderboard(?:\s+(?:and|&)\s+methodology)?|methodology|results|benchmark results)\s*$/i;
/** Titles of explainers and guides, which name benchmarks without launching one: "Inverted Index Explained". */
const EXPLAINER = /\b(?:explained|guide|tutorial|overview|cheat ?sheet|introduction to|what is|how to|vs\.?)\b|\bon\s+(?:the\s+)?[\w-]+\s+benchmark\b/i;
const benchWord = /\b(?:bench(?:mark)?|eval|arena|gym|exam|index|leaderboard)\b|bench\b/i;
/** Words a post title puts before a name: "Why Agents' Last Exam", "Introducing FrontierBreach". */
const LEAD_WORDS = /^(?:why|how|what|when|where|who|before|after|inside|introducing|announcing|meet|launching|releasing)\s+/i;
const UA_TOKEN = 'benchmark-almanac';
/** How much of a page's opening the audit check reads: a whole long page names every kind of problem somewhere. */
const AUDIT_CHARS = 3000;

/** Curated allowlist of high-signal eval vendors, safety orgs, and labs to watch even before 2+ catalog links exist. */
export const SEED_SITES: readonly { host: string; org: string }[] = [
  { host: 'pareto.ai', org: 'Pareto' },
  { host: 'antinuous.com', org: 'Antinuous' },
  { host: 'freesolo.co', org: 'FreeSolo' },
  { host: 'axilon.com', org: 'Axilon' },
  { host: 'openssi.dev', org: 'OpenSSI' },
  { host: 'phylo.bio', org: 'Phylo' },
  { host: 'you.com', org: 'You.com' },
  { host: 'palisaderesearch.org', org: 'Palisade Research' },
  { host: 'redwoodresearch.org', org: 'Redwood Research' },
  { host: 'blog.redwoodresearch.org', org: 'Redwood Research' },
  { host: 'browserbase.com', org: 'Browserbase' },
  { host: 'e2b.dev', org: 'E2B' },
  { host: 'baseten.co', org: 'Baseten' },
  { host: 'valenlabs.com', org: 'Valen Labs' },
  { host: 'decagon.ai', org: 'Decagon' },
  { host: 'snorkel.ai', org: 'Snorkel AI' },
  { host: 'apolloresearch.ai', org: 'Apollo Research' },
  { host: 'aisi.gov.uk', org: 'UK AI Security Institute' },
  { host: 'arcprize.org', org: 'ARC Prize' },
  { host: 'mercor.com', org: 'Mercor' },
  { host: 'surgehq.ai', org: 'Surge AI' },
  { host: 'turing.com', org: 'Turing' },
  { host: 'toloka.ai', org: 'Toloka' },
  { host: 'micro1.ai', org: 'Micro1' },
  { host: 'patronus.ai', org: 'Patronus AI' },
  { host: 'braintrust.dev', org: 'Braintrust' },
  { host: 'promptfoo.dev', org: 'Promptfoo' },
  { host: 'vellum.ai', org: 'Vellum' },
  { host: 'confident-ai.com', org: 'Confident AI' },
  { host: 'grayswan.ai', org: 'Gray Swan AI' },
  { host: 'euroeval.com', org: 'EuroEval' },
  { host: 'mera.a-ai.ru', org: 'MERA' },
  { host: 'swe-rebench.com', org: 'SWE-rebench' },
  { host: 'livebench.ai', org: 'LiveBench' },
  // companies that publish audits of other makers' benchmarks
  { host: 'preferencemodel.com', org: 'Preference Model' },
  { host: 'usetokenless.com', org: 'Tokenless' },
];

export interface Site {
  host: string;
  org: string;
  records: number;
  rootRecords?: number;
  /** PhAIL lists its protocols at separate, undated URLs. */
  protocols?: Set<string>;
  /** On note.com each account has its own maker and publication history. */
  accounts?: Map<string, Site>;
}

export interface CatalogRecord {
  org?: string;
  released?: string;
  links?: Record<string, string | string[] | undefined>;
}

/** Registrable root domain for a hostname: "labs.turing.com" -> "turing.com", "a.b.co.uk" -> "b.co.uk". */
export function rootDomain(host: string): string {
  const h = host.toLowerCase().replace(/^www\./, '');
  const parts = h.split('.').filter(Boolean);
  if (parts.length <= 2) return h;
  return MULTI_TLD.test(h) ? parts.slice(-3).join('.') : parts.slice(-2).join('.');
}

/** YYYY-MM string `months` calendar months before `fromDate` (YYYY-MM-DD). */
export function monthsAgoYYYYMM(months: number, fromDate = TODAY): string {
  const [y, m] = fromDate.slice(0, 7).split('-').map(Number);
  const total = y * 12 + (m - 1) - months;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/** Pure builder behind `catalogSites`, accepting a benchmark list for deterministic testing. */
export function buildCatalogSites(
  registry: CatalogRecord[],
  min = 2,
  opts: { today?: string; seeds?: readonly { host: string; org: string }[] } = {},
): Site[] {
  const cutoff = monthsAgoYYYYMM(24, opts.today ?? TODAY);
  const seeds = opts.seeds ?? SEED_SITES;
  const hostOrgs = new Map<string, Map<string, number>>();
  const hostLatest = new Map<string, string>();
  const rootOrgs = new Map<string, Map<string, number>>();
  const rootCount = new Map<string, number>();
  const accounts = new Map<string, Site>();
  const protocols = new Set<string>();

  for (const b of registry) {
    const hosts = new Set<string>();
    const authors = new Set<string>();
    for (const [kind, v] of Object.entries(b.links ?? {}))
      for (const u of ([] as unknown[]).concat(kind === 'paper' || kind === 'repo' || kind === 'dataset' ? [] : v)) {
        if (typeof u !== 'string') continue;
        try {
          const page = new URL(u);
          const h = page.hostname.toLowerCase().replace(/^www\./, '');
          if (h === 'phail.ai' && kind === 'leaderboard') protocols.add(page.pathname.replace(/\/$/, ''));
          if (h === 'note.com') {
            const author = noteAuthor(page.pathname);
            if (!author || !b.org) continue;
            authors.add(author);
          }
          if (!SKIP_HOSTS.test(h) && !pausedHost(h)) hosts.add(h);
        } catch {
          // a malformed link names no site
        }
      }
    if (b.org) for (const author of authors) {
      const existing = accounts.get(author);
      if (existing) {
        existing.records++;
        if (existing.org !== b.org) existing.org = '';
      } else accounts.set(author, { host: 'note.com', org: b.org, records: 1 });
    }
    const roots = new Set<string>();
    for (const h of hosts) {
      const orgs = hostOrgs.get(h) ?? new Map<string, number>();
      orgs.set(b.org ?? '', (orgs.get(b.org ?? '') ?? 0) + 1);
      hostOrgs.set(h, orgs);
      const rel = (b.released ?? '').slice(0, 7);
      if (rel > (hostLatest.get(h) ?? '')) hostLatest.set(h, rel);
      const r = rootDomain(h);
      if (h !== 'atlas.village.dev' && !SKIP_HOSTS.test(r)) roots.add(r);
    }
    for (const r of roots) {
      rootCount.set(r, (rootCount.get(r) ?? 0) + 1);
      const orgs = rootOrgs.get(r) ?? new Map<string, number>();
      orgs.set(b.org ?? '', (orgs.get(b.org ?? '') ?? 0) + 1);
      rootOrgs.set(r, orgs);
    }
  }

  const dominant = (orgs?: Map<string, number>) => (orgs?.size ? [...orgs].sort((a, b) => b[1] - a[1])[0][0] : '');
  const sum = (orgs?: Map<string, number>) => (orgs ? [...orgs.values()].reduce((a, b) => a + b, 0) : 0);
  const byHost = new Map<string, Site>();

  for (const [host, orgs] of hostOrgs) {
    const records = sum(orgs);
    const root = rootDomain(host);
    const rootRecords = Math.max(records, rootCount.get(root) ?? 0);
    const recentSingle = min <= 2 && records === 1 && !ACADEMIC_HOST.test(host) && (hostLatest.get(host) ?? '') >= cutoff;
    if (records >= min || recentSingle) byHost.set(host, { host, org: dominant(orgs), records, rootRecords });
  }

  // Root-domain promotion: when a subdomain has >= 2 records, also watch its registrable root domain.
  for (const [host, orgs] of hostOrgs) {
    const records = sum(orgs);
    if (records < 2 || host === 'atlas.village.dev') continue;
    const root = rootDomain(host);
    if (root === host || SKIP_HOSTS.test(root) || byHost.has(root)) continue;
    const direct = sum(hostOrgs.get(root));
    const org = dominant(rootOrgs.get(root)) || dominant(orgs);
    byHost.set(root, { host: root, org, records: direct, rootRecords: Math.max(direct, rootCount.get(root) ?? 0) });
  }

  // Merge curated allowlist, keeping higher record counts when already cataloged.
  for (const seed of seeds) {
    const host = seed.host.toLowerCase().replace(/^www\./, '');
    if (SKIP_HOSTS.test(host) || pausedHost(host)) continue;
    const root = rootDomain(host);
    const rootRecords = rootCount.get(root) ?? 0;
    const existing = byHost.get(host);
    if (existing) {
      if (!existing.org) existing.org = seed.org;
      existing.rootRecords = Math.max(existing.rootRecords ?? existing.records, rootRecords);
    } else {
      const direct = sum(hostOrgs.get(host));
      byHost.set(host, { host, org: seed.org, records: direct, rootRecords: Math.max(direct, rootRecords) });
    }
  }

  const notes = byHost.get('note.com');
  if (notes) notes.accounts = accounts;
  // A link from a catalog entry to this directory does not identify the maker of its other entries.
  const atlas = byHost.get('atlas.village.dev');
  if (atlas) atlas.org = '';
  const phail = byHost.get('phail.ai');
  if (phail) phail.protocols = protocols;

  return [...byHost.values()].sort((a, b) => (b.rootRecords ?? b.records) - (a.rootRecords ?? a.records) || b.records - a.records || a.host.localeCompare(b.host));
}

/** Sites to watch: cataloged makers (min records, recent non-academic singletons, promoted root domains) plus curated seeds. */
export function catalogSites(min = 2): Site[] {
  const registry = readJson<CatalogRecord[]>(dataPath('benchmarks.json'));
  return buildCatalogSites(registry, min);
}

// ---- robots.txt ------------------------------------------------------------------------------------
export interface Robots {
  /** Allow and Disallow rules, compiled once: a sitemap can list a hundred thousand pages. */
  rules: { re: RegExp; length: number; allow: boolean }[];
  delay: number;
  sitemaps: string[];
}
/** The rules robots.txt gives this reader: its own group if it has one, else the group for every agent. */
export function parseRobots(txt: string, agent = UA_TOKEN): Robots {
  const groups: { agents: string[]; allow: string[]; disallow: string[]; delay: number }[] = [];
  const sitemaps: string[] = [];
  let cur: (typeof groups)[number] | undefined;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const [field, value] = [m[1].toLowerCase(), m[2].trim()];
    if (field === 'sitemap') {
      if (value) sitemaps.push(value);
      continue;
    }
    if (field === 'user-agent') {
      if (!cur || !lastWasAgent) groups.push((cur = { agents: [], allow: [], disallow: [], delay: 0 }));
      cur.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!cur) continue;
    if (field === 'allow' && value) cur.allow.push(value);
    else if (field === 'disallow' && value) cur.disallow.push(value);
    else if (field === 'crawl-delay') cur.delay = Number(value) || 0;
  }
  const mine = groups.filter((g) => g.agents.some((a) => a !== '*' && agent.toLowerCase().includes(a)));
  const pick = mine.length ? mine : groups.filter((g) => g.agents.includes('*'));
  const rules = [...pick.flatMap((g) => g.disallow.map((r) => ({ r, allow: false }))), ...pick.flatMap((g) => g.allow.map((r) => ({ r, allow: true })))].map(({ r, allow }) => ({ re: ruleRe(r), length: r.length, allow }));
  return { rules, delay: Math.max(0, ...pick.map((g) => g.delay)), sitemaps };
}
const ruleRe = (rule: string) => new RegExp('^' + rule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
/** Whether robots.txt lets this reader fetch a path: the longest matching rule wins, and Allow wins a tie. */
export function allowed(robots: Robots, path: string): boolean {
  let best = -1;
  let ok = true;
  for (const rule of robots.rules)
    if ((rule.length > best || (rule.length === best && rule.allow)) && rule.re.test(path)) {
      best = rule.length;
      ok = rule.allow;
    }
  return ok;
}

// ---- sitemaps --------------------------------------------------------------------------------------
export interface Entry {
  url: string;
  date?: string;
  title?: string;
}
/** The <url> or <sitemap> entries of a sitemap, with their lastmod dates. */
export function parseSitemap(xml: string): { index: boolean; entries: Entry[] } {
  const index = /<sitemapindex\b/i.test(xml);
  const entries: Entry[] = [];
  for (const m of xml.matchAll(/<(url|sitemap)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const loc = m[2].match(/<loc>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/loc>/i)?.[1];
    if (!loc) continue;
    const date = m[2].match(/<lastmod>\s*([\d-]{10})/i)?.[1];
    entries.push({ url: decode(loc.trim()), date });
  }
  return { index, entries };
}

const short = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 7);
const pathOf = (u: string) => {
  try {
    const x = new URL(u);
    return x.pathname + x.search;
  } catch {
    return '';
  }
};
const sameSite = (u: string, host: string) => {
  try {
    const h = new URL(u).hostname.toLowerCase().replace(/^www\./, '');
    return h === host || h.endsWith(`.${host}`);
  } catch {
    return false;
  }
};
const noteAuthor = (path: string) => path.match(/^\/([\w-]+)\/n\/[\w-]+\/?$/)?.[1];

/** Limit shared publishing sites to accounts whose owner the catalog identifies. */
export function siteForPage(site: Site, url: string): Site | undefined {
  if (!site.accounts) return site;
  if (!URL.canParse(url)) return;
  const page = new URL(url);
  if (page.hostname.replace(/^www\./, '') !== site.host) return;
  const author = noteAuthor(page.pathname);
  const account = author && site.accounts.get(author);
  return account && account.org ? account : undefined;
}

// Community boards can use plain task names without a benchmark keyword in the slug.
const valsBoard = /^https:\/\/www\.vals\.ai\/community\/[a-z0-9][a-z0-9_-]*\/?$/;

/** Ranks a page address: benchmark-like first, then posts. Zero means not worth opening. */
export function pageRank(url: string): number {
  const p = pathOf(url);
  if (!p || p === '/' || SKIP_PATH.test(p)) return 0;
  const host = new URL(url).hostname.replace(/^www\./, '');
  const path = p.split('?')[0];
  if (valsBoard.test(url)) return 2;
  if (host === 'phail.ai' && (path.startsWith('/model/') || path === '/holidays')) return 0;
  if (host === '21st.dev' && /^\/@[^/]+\/(?:templates|components)(?:\/|$)/i.test(path)) return 0;
  if (host === 'atlas.village.dev' && /^\/models(?:\/|$)/.test(path)) return 0;
  // A glossary definition can also look like an audit. Exclude it before either queue sees the page.
  if (host === 'braintrust.dev' && /^\/encyclopedia(?:\/|$)/i.test(path)) return 0;
  if (host === 'unipd.it' && /^\/(?:en\/)?corsi-di-laurea(?:\/|$)/i.test(path)) return 0;
  // Directories and developer guides can mention dozens of benchmarks. Keep checking their individual releases.
  if (host === 'epoch.ai' && /^\/benchmarks\/reviews\/?$/.test(path)) return 0;
  if (host === 'dualentry.com' && /^\/benchmarks\/?$/.test(path)) return 0;
  if (host === 'convex.dev' && (path.startsWith('/typescript/advanced/type-operators-manipulation/') || /^\/components\/convex-evalbench\/?$/.test(path))) return 0;
  // Both languages use the same public results file. Discover the English page once.
  if (host === 'dubovskylabs.com' && /^\/sk\/(?:baa|gta)-benchmark(?:\/index\.html|\/)?$/.test(path)) return 0;
  // The two makers document how to review or choose benchmarks. These pages do not launch one.
  if (host === 'epoch.ai' && /^\/data\/benchmark-reviews-documentation\/methodology(?:\/v\d+\.\d+)?\/?$/.test(path)) return 0;
  if (host === 'agent-compass.mintlify.app' && /^\/en\/user_guide\/modules\/benchmarks\/overview\/?$/.test(path)) return 0;
  // These URLs describe single checkpoints, including a task titled “Terminal Suite Audit”.
  if (host === 'agenticrl-bench.env-lab.ai' && /^\/tasks\/evaluation-checkpoint_selection-[a-z0-9-]+\/?$/.test(path)) return 0;
  if (host === 'note.com' && noteAuthor(path)) return 1;
  const slug = p.split('/').filter(Boolean).pop() ?? '';
  // a page under /benchmarks/ or /leaderboard/ counts like one whose own name says so (vals.ai/benchmarks/a2j)
  if (BENCH_PATH.test(p.split('?')[0])) return 2;
  if (POST_PATH.test(p) || /-/.test(slug)) return 1;
  return 0;
}

const description = (html: string) => decode((html.match(/<meta[^>]+(?:name="description"|property="og:description")[^>]+content="([^"]+)"/i) ?? [])[1] ?? '');

// These guides and result posts use benchmark titles. Keep their text for audit discovery.
// Limit each decision to the reviewed host, path and complete article title.
const reviewedArticles = new Map([
  ['ai.g2.com/build-notes/elevenlabs-tops-g2-s-cx-ai-agent-leaderboard', "ElevenLabs Tops G2's CX AI Agent Leaderboard"],
  ['glean.com/blog/2025-search-tool-benchmark-key-metrics-to-evaluate-accuracy-and-speed', 'Enterprise search tool benchmark: metrics and test datasets'],
  ['deepgram.com/blog/speech-to-text-benchmarks', 'Speech-to-text API benchmarks: Accuracy, speed, and cost compared'],
  ['dualentry.com/blog/qwen4-max-falls-short-of-top-accounting-ai-rankings', 'Qwen4-Max Falls Short of Top Accounting AI Rankings'],
]);

/** What one page launches, if anything: the names it introduces, or a benchmark its title names. */
export function pageFinds(html: string, url: string): { names: string[]; introduced: boolean; title: string; text: string } {
  const title = decode(
    (html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i) ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1] ?? '',
  )
    .replace(/\s+/g, ' ')
    .trim();
  const main = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? html.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ?? html.replace(/<(script|style|nav|footer|header)\b[\s\S]*?<\/\1>/gi, '');
  const text = stripTags(main).replace(/\s+/g, ' ').slice(0, 12_000);
  // the post's own title, without the site name after a bar or dash, and without a lead word: "Why Agents' Last Exam"
  const head = title.split(/\s+[|·•›»–—-]\s+/)[0].trim();
  // (a heading runs into the paragraph under it once tags are gone: "Introducing AutoCAD Bench A 50-task benchmark")
  const clean = (n: string) => n.replace(LEAD_WORDS, '').replace(PAGE_SUFFIX, '').replace(/\s+(?:A|An|The)$/, '').trim();
  const path = pathOf(url).split('?')[0];
  const host = path ? new URL(url).hostname.replace(/^www\./, '') : '';
  if (valsBoard.test(url)) {
    // Match the page identity and the five-system minimum used for community boards.
    const canonical = html.match(/<meta\b[^>]*property="og:url"[^>]*content="([^"]+)"/i)?.[1];
    const name = stripTags(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
    const systems = [...main.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)]
      .map(m => stripTags(m[1]).match(/^Systems\s*\(\s*(\d+)\s*\)$/)?.[1]).find(Boolean);
    const board = canonical === url && name && !GENERIC_NAME.test(name) && head === name + ' Leaderboard and Methodology' && Number(systems) >= 5;
    return { names: board ? [name] : [], introduced: false, title: head, text };
  }
  // Every PhAIL title starts with the same site name. The board supplies the task
  // underneath the heading and repeats its protocol ID on the episode list.
  if (host === 'phail.ai' && path.startsWith('/benchmark/')) {
    const slug = path.match(/^\/benchmark\/([a-z0-9][\w.-]*)\/?$/i)?.[1];
    const replay = html.match(/<positronic-replay\b[^>]*\bdata-benchmark="([^"]+)"/i)?.[1];
    const details = stripTags(html.match(/<p class="bench-details">([\s\S]*?)<\/p>/i)?.[1] ?? '').trim();
    const task = details.split(' · ')[0].trim();
    if (!task || !slug || replay !== slug || /\bnot a benchmark\b/i.test(details))
      return { names: [], introduced: false, title, text };
    const name = 'PhAIL ' + task;
    return { names: [name], introduced: true, title: name, text };
  }
  const reviewed = reviewedArticles.get(host + path.replace(/\/$/, ''));
  if (reviewed && title.replace(/’/g, "'").replace(/\s+\|\s+(?:G2 AI|Deepgram)$/, '') === reviewed)
    return { names: [], introduced: false, title: head, text };
  // Speko publishes an individual result page under the board for each model.
  if (host === 'speko.com' && /^\/benchmarks\/(?:llm|stt|tts|s2s)\/[^/]+\/?$/.test(path)) {
    const about = description(html);
    if (/\bon the public Speko [\w-]+ benchmark:/i.test(about) && !/\b(?:introducing|new protocol|revised scoring)\b/i.test(head))
      return { names: [], introduced: false, title: head, text };
  }
  // This study varies the conditions of ImpossibleBench. Keep the text for audit detection.
  if (host === 'far.ai' && path.replace(/\/$/, '') === '/blog/missing-link-evaluation-awareness-behavior' &&
      head === 'The Missing Link Between Evaluation Awareness and Behavior') {
    return { names: [], introduced: false, title: head, text };
  }
  // The title of a Village leaderboard includes the track, often after a colon.
  if (host === 'atlas.village.dev' && /^\/benchmarks\/[^/]+\/?$/.test(path) && /\s+leaderboard$/i.test(head)) {
    const name = clean(head);
    if (name && !GENERIC_NAME.test(name)) return { names: [name], introduced: false, title: head, text };
  }
  // an explainer or a guide is not a launch, and a whole sentence is not a name
  if (EXPLAINER.test(head)) return { names: [], introduced: false, title: head, text };
  const slug = key(pathOf(url).split('/').filter(Boolean).pop() ?? '');
  // a launch counts when the page's title or address carries the name, so a "Request a demo" button does not
  const launched = launchNames(text.slice(0, 4000), head)
    .map(clean)
    .filter((n) => !GENERIC_NAME.test(n) && (key(head).includes(key(n)) || (slug && slug.includes(key(n).slice(0, 8)))));
  if (launched.length) return { names: [...new Set(launched)], introduced: true, title: head, text };
  // a short title that names the benchmark is the name, with its maker and version: "Ramp SWE-Bench v2", not "SWE-Bench"
  const lead = head.split(/:\s/)[0];
  const short = clean(lead.replace(PAGE_SUFFIX, ''));
  if (short && short.split(/\s+/).length <= 6 && !GENERIC_NAME.test(short) && (benchWord.test(short) || names(short).length || PAGE_SUFFIX.test(lead)))
    return { names: [short], introduced: false, title: head, text };
  // a benchmark page titled only with the site's name: its address names it (cursor.com/cursorbench)
  const slugWord = pathOf(url).split(/[?#]/)[0].split('/').filter(Boolean).pop() ?? '';
  if (head.split(/\s+/).length <= 2 && /bench|arena|leaderboard/i.test(slugWord) && !GENERIC_NAME.test(slugWord.replace(/[-_]+/g, ' ')))
    return { names: [slugWord], introduced: false, title: head, text };
  const titled = [...names(head), ...phraseNames(head)].map(clean).filter((n) => n && !GENERIC_NAME.test(n));
  if (titled.length) return { names: [...new Set(titled)], introduced: false, title: head, text };
  // a page about a leaderboard or a benchmark that names none in its title: "Q4 2026 capability update"
  if (stageA(head, text.slice(0, 3000), false) >= 5 || (BENCH_PATH.test(pathOf(url).split('/').pop() ?? '') && /\b(leaderboard|benchmark)\b/i.test(text.slice(0, 3000)))) {
    const n = clean(paperName(head, text.slice(0, 3000)));
    if (n && !GENERIC_NAME.test(n)) return { names: [n], introduced: false, title: head, text };
  }
  return { names: [], introduced: false, title: head, text };
}

/** Extracts same-site links from a hub page whose address looks like a benchmark or post. */
export function extractHubLinks(html: string, baseUrl: string, host: string): Entry[] {
  const out: Entry[] = [];
  const seenUrls = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
    const raw = decode((m[1] ?? m[2] ?? '').trim());
    if (!raw || /^(?:mailto:|javascript:|tel:|#)/i.test(raw)) continue;
    let abs: string;
    try {
      const u = new URL(raw, baseUrl);
      u.hash = '';
      abs = u.toString();
    } catch {
      continue;
    }
    const p = pathOf(abs);
    if (!sameSite(abs, host) || NON_ENGLISH_PREFIX.test(p) || DOCS_PREFIX.test(p) || pageRank(abs) === 0) continue;
    const norm = abs.replace(/\/$/, '');
    if (seenUrls.has(norm)) continue;
    seenUrls.add(norm);
    out.push({ url: abs });
  }
  return out;
}

/** Filters entries (locale/docs, same-site, robots) and picks new ones by date or list diff. */
export function selectFreshEntries(
  rawEntries: Entry[],
  host: string,
  robots: Robots,
  from: string,
  prevSeen?: string[],
): { entries: Entry[]; fresh: Entry[]; mode: string; ids?: string[]; isBaseline: boolean } {
  const entries = rawEntries.filter((e) => {
    const p = pathOf(e.url);
    return sameSite(e.url, host) && allowed(robots, p) && !NON_ENGLISH_PREFIX.test(p) && !DOCS_PREFIX.test(p);
  });
  const dated = entries.filter((e) => e.date);
  const inWindow = dated.filter((e) => e.date! >= from);
  // a site that dates most pages in the window stamps every page with the build date: compare lists instead
  const fakeBuildDates = inWindow.length > 30 && inWindow.length > dated.length * 0.5;
  const large = entries.length > MAX_PAGES;
  const trustDates = !fakeBuildDates && (large ? dated.length > 0 : dated.length >= entries.length * 0.8);
  if (trustDates) {
    const picked = inWindow.slice(0, MAX_PAGES);
    return { entries: large ? picked : entries, fresh: picked, mode: 'dates', isBaseline: false };
  }
  const worth = entries.filter((e) => pageRank(e.url) > 0);
  if (worth.length > MAX_UNDATED) return { entries, fresh: [], mode: 'too many undated pages', isBaseline: false };
  const ids = worth.map((e) => short(pathOf(e.url)));
  const isBaseline = !prevSeen;
  const old = new Set(prevSeen ?? ids);
  // Vals dates its community boards independently of the many model pages stamped at build time.
  // Keep recent boards due until opened, including pages that missed the previous run's budget.
  const fresh = worth.filter((e) => valsBoard.test(e.url) && e.date
    ? e.date >= from && e.date <= TODAY
    : !old.has(short(pathOf(e.url))));
  return { entries, fresh, mode: isBaseline ? 'list, first baseline' : 'list', ids, isBaseline };
}

// The first sitemap scan saved both simulation boards as seen without cataloging
// them. Reconcile the allowed board URLs against the catalog on every scan, even
// after a failed page read. Keep ordinary freshness rules for news and other sites.
export function pagesToCheck(site: Site, selection: Pick<ReturnType<typeof selectFreshEntries>, 'entries' | 'fresh'>): Entry[] {
  if (site.host !== 'phail.ai' || !site.protocols) return selection.fresh;
  const missing = new Map<string, Entry>();
  for (const entry of selection.entries) {
    const path = entry.url.match(/^https:\/\/phail\.ai(\/benchmark\/[a-z0-9][\w.-]*)\/?$/i)?.[1];
    if (path && !site.protocols.has(path)) missing.set(path, entry);
  }
  return [...missing.values(), ...selection.fresh.filter(e => !pathOf(e.url).startsWith('/benchmark/'))];
}

/**
 * How a find on a watched site is attributed: curated on trusted orgs for launches or dedicated /benchmarks/ pages.
 * A maker with two cataloged benchmarks is trusted for a page that does both: it launches the benchmark by name and
 * its address is a benchmark's own page (Markov's third benchmark, Clash Royale Bench, sat one point under the bar).
 */
export function siteAttribution(site: Site, entryUrl: string, introduced: boolean, rank: number): { curated: { source: string; url: string } } | { feed: string } {
  if (site.host === 'atlas.village.dev') return { feed: 'Village LLM Atlas' };
  const records = site.rootRecords ?? site.records;
  return ((introduced || rank === 2) && records >= 3) || (introduced && rank === 2 && records >= 2)
    ? { curated: { source: `${site.org} site`, url: entryUrl } }
    : { feed: `${site.org} site` };
}

/** Sites with this many records are read first, every run. */
const HEAD_RECORDS = 3;
/** Runs in one turn of the rotation: the job runs four times a day. */
const ROTATION_RUNS = 4;
/**
 * The order one run reads the sites in. Sites with HEAD_RECORDS or more records keep their place at the front. The
 * rest start a quarter of the way further along each run, because a run's time ends before the list does: in a
 * fixed order the last 170 to 230 sites (makers with one record, and the seeds) were read rarely or never.
 */
export function readingOrder(list: Site[], run: number): Site[] {
  const head = list.filter((s) => (s.rootRecords ?? s.records) >= HEAD_RECORDS);
  const tail = list.filter((s) => (s.rootRecords ?? s.records) < HEAD_RECORDS);
  if (!tail.length) return head;
  const start = (Math.ceil(tail.length / ROTATION_RUNS) * (((run % ROTATION_RUNS) + ROTATION_RUNS) % ROTATION_RUNS)) % tail.length;
  return [...head, ...tail.slice(start), ...tail.slice(0, start)];
}

/** The key of one opened page in the `opened` list: the address with its date, so a page that changes is opened again. */
export const openedKey = (e: { url: string; date?: string }) => short(`${e.url}|${e.date ?? ''}`);
const OPENED = 'opened:catalog-sites';
/** Opened pages the list keeps: more than the runs of one window can open. */
const OPENED_MAX = 2400;

// ---- the reader ------------------------------------------------------------------------------------
export async function sites(r: Reader) {
  // SITES_ONLY=host,host reads only those sites, for checking whether a page would be found
  const only = new Set((process.env.SITES_ONLY ?? '').split(',').map((h) => h.trim().toLowerCase().replace(/^www\./, '')).filter(Boolean));
  const run = Number(process.env.SITES_RUN ?? Math.floor(Date.now() / (6 * 3600 * 1000)));
  const list = readingOrder(catalogSites(), run).filter((s) => !only.size || only.has(s.host));
  // pages earlier runs opened, as "day:key", kept while their day is in the window
  const openedBefore = (seen[OPENED] ?? []).filter((x) => x.slice(0, 10) >= FROM);
  const wasOpened = new Set(openedBefore.map((x) => x.slice(11)));
  const openedNow: string[] = [];
  let skippedOpened = 0;
  const started = Date.now();
  // leave time to open pages and close the reader inside its limit
  const budget = Number(process.env.SITES_BUDGET_MS ?? 200_000);
  let pagesOpened = 0;
  let unreadable = 0;
  let noSitemap = 0;
  let baselines = 0;
  const pending: { site: Site; entry: Entry; rank: number; robots: Robots }[] = [];

  const phaseOne = started + budget * 0.55;
  const late = () => Date.now() > phaseOne;
  const stats: string[] = [];
  // with SITES_DEBUG set, every page each site listed, for checking a replay
  const listed: string[] = [];
  /** A sitemap or feed, unless it is larger than MAX_BYTES (a store or docs site lists every page it has). */
  async function capped(url: string): Promise<string> {
    const res = await r.request(url, { timeout: 20_000, tries: 1 });
    if (Number(res.headers.get('content-length') ?? 0) > MAX_BYTES) {
      await res.body?.cancel();
      return '';
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const text = (url.endsWith('.gz') ? gunzipSync(buf) : buf).toString('utf8');
    return text.length > MAX_BYTES * 4 ? '' : text;
  }

  async function readSite(site: Site) {
    const t0 = Date.now();
    const base = `https://${site.host}`;
    const robotsTxt = await r.text(`${base}/robots.txt`, { timeout: 15_000, tries: 1 }).catch(() => '');
    const robots = parseRobots(/<html/i.test(robotsTxt) ? '' : robotsTxt);
    if (!allowed(robots, '/')) return void stats.push(`${site.host}\tbarred by robots.txt`);
    // sitemaps first, then the home page's feed, then HTML hub pages
    let entries: Entry[] = [];
    let how = 'sitemap';
    const queue = robots.sitemaps.length ? robots.sitemaps.slice(0, SITEMAP_CHILDREN) : [`${base}/sitemap.xml`];
    let fetched = 0;
    const siteLate = () => late() || Date.now() - t0 > SITE_SECONDS * 1000;
    while (queue.length && fetched < SITEMAP_CHILDREN + 1 && !siteLate()) {
      const sm = queue.shift()!;
      if (!allowed(robots, pathOf(sm))) continue;
      fetched++;
      const xml = await capped(sm).catch(() => '');
      if (!/<(urlset|sitemapindex)\b/i.test(xml)) continue;
      const { index, entries: es } = parseSitemap(xml);
      if (index) {
        // child sitemaps: the ones changed in the window, else the post and page lists
        const kids = es.filter((e) => !e.date || e.date >= FROM).sort((a, b) => Number(POSTS_MAP.test(b.url)) - Number(POSTS_MAP.test(a.url)));
        queue.push(...kids.slice(0, SITEMAP_CHILDREN).map((e) => e.url));
      } else entries.push(...es);
    }
    if (!entries.length && !siteLate()) {
      how = 'feed';
      const home = await r.text(base, { timeout: 15_000, tries: 1 }).catch(() => '');
      const feed = home.match(/<link[^>]+type="application\/(?:rss|atom)\+xml"[^>]*>/i)?.[0].match(/href="([^"]+)"/)?.[1];
      if (feed) {
        const url = new URL(decode(feed), base).toString();
        const xml = allowed(robots, pathOf(url)) ? await capped(url).catch(() => '') : '';
        entries = parseFeed(xml).map((p) => ({ url: p.link, date: p.date, title: p.title }));
      }
      if (!entries.length && !siteLate()) {
        how = 'hub';
        const seenHub = new Set<string>();
        const delayMs = Math.min(5, Math.max(0, robots.delay)) * 1000;
        let hubFetches = 0;
        for (const hp of HUB_PATHS) {
          if (siteLate()) break;
          if (!allowed(robots, hp)) continue;
          let html = '';
          if (hp === '/') html = home;
          else {
            if (hubFetches > 0 && delayMs > 0) await new Promise((res) => setTimeout(res, delayMs));
            hubFetches++;
            html = await r.text(`${base}${hp}`, { timeout: 15_000, tries: 1 }).catch(() => '');
          }
          if (!html) continue;
          for (const e of extractHubLinks(html, `${base}${hp}`, site.host)) {
            const norm = e.url.replace(/\/$/, '');
            if (seenHub.has(norm)) continue;
            seenHub.add(norm);
            entries.push(e);
          }
        }
      }
      if (!entries.length) {
        if (!home) unreadable++;
        else noSitemap++;
        return void stats.push(`${site.host}\t${home ? 'no sitemap, feed, or hub links' : 'unreadable'}\t${Date.now() - t0} ms`);
      }
    }
    r.read(entries.length);
    const name = `site:${site.host}`;
    const eligible = site.accounts ? entries.filter((entry) => siteForPage(site, entry.url)) : entries;
    const sel = selectFreshEntries(eligible, site.host, robots, FROM, seen[name]);
    if (sel.isBaseline) baselines++;
    if (sel.ids?.length) r.remember(name, sel.ids);
    let n = 0;
    for (const entry of pagesToCheck(site, sel)) {
      const rank = pageRank(entry.url);
      if (!rank) continue;
      const publisher = siteForPage(site, entry.url);
      if (!publisher) continue;
      n++;
      if (wasOpened.has(openedKey(entry))) skippedOpened++;
      else pending.push({ site: publisher, entry, rank, robots });
    }
    stats.push(`${site.host}\t${how}\t${sel.entries.length} pages\t${sel.mode}\t${n} new\t${Date.now() - t0} ms`);
    if (process.env.SITES_DEBUG) listed.push(...sel.entries.map((e) => `${site.host}\t${sel.mode}\t${e.url}`));
  }

  // read the sites, a few at a time
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < list.length && !late()) {
        const site = list[next++];
        await readSite(site).catch(() => unreadable++);
      }
    }),
  );

  if (process.env.SITES_DEBUG) {
    writeFileSync(process.env.SITES_DEBUG, stats.join('\n') + '\n');
    writeFileSync(`${process.env.SITES_DEBUG}.pages`, listed.join('\n') + '\n');
  }
  // open the best pages, one at a time per site, until the budget runs out
  const bySite = new Map<string, typeof pending>();
  for (const p of pending.sort((a, b) => b.rank - a.rank || (b.entry.date ?? '').localeCompare(a.entry.date ?? ''))) {
    const l = bySite.get(p.site.host) ?? [];
    if (l.length < PAGES_PER_SITE) l.push(p);
    bySite.set(p.site.host, l);
  }
  const queues = [...bySite.values()];
  let qi = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (qi < queues.length && pagesOpened < PAGES_TOTAL && Date.now() - started < budget) {
        const q = queues[qi++];
        for (const p of q) {
          if (pagesOpened >= PAGES_TOTAL || Date.now() - started >= budget) break;
          pagesOpened++;
          const html = await r.text(p.entry.url, { timeout: 20_000, tries: 1 }).catch(() => '');
          if (html) {
            const result = pageFinds(html, p.entry.url);
            if (!valsBoard.test(p.entry.url) || result.names.length) {
              openedNow.push(`${TODAY}:${openedKey(p.entry)}`);
              found(p.site, p.entry, html, p.rank, result);
            }
          }
          await new Promise((res) => setTimeout(res, Math.min(10, Math.max(1, p.robots.delay)) * 1000));
        }
      }
    }),
  );

  function found(site: Site, entry: Entry, html: string, rank: number, f: ReturnType<typeof pageFinds>) {
    // a post about problems in a benchmark we catalog, judged on its title, its summary line and its opening
    const about = description(html);
    const how = siteAttribution(site, entry.url, f.introduced, rank);
    const source = 'curated' in how ? how.curated.source : how.feed;
    const audit = noteAudit({ title: f.title, text: `${about} ${f.text.slice(0, AUDIT_CHARS)}`, url: entry.url, source, date: entry.date?.slice(0, 10) });
    // an audit says who released the benchmark it examines ("Mercor recently released CoworkerBench"), which reads
    // like a launch by the auditor: a second benchmark of that name from another maker
    if (audit) f.names = f.names.filter((n) => !knownId(n));
    if (!f.names.length) return;
    const all = `${f.title} ${f.text}`;
    const repo = [...html.matchAll(/href="(https:\/\/github\.com\/[^"]+)"/g)].map((m) => githubRepo(m[1])).find((x) => !!x && !/\/(?:sponsors|orgs|topics|features|about|login)\b/.test(x));
    for (const nm of f.names.filter((n) => n.length <= 60)) {
      // a launch or dedicated benchmark page on the site of a maker with three or more cataloged benchmarks is the
      // maker's own word, like a lab's launch post. Anything else waits on the watch list for a second source.
      r.add(
        {
          key: key(nm),
          name: nm,
          title: f.title || nm,
          url: entry.url,
          org: valsBoard.test(entry.url) ? undefined : site.org || undefined,
          repo: repo && key(repo.split('/').pop() ?? '').includes(key(nm).slice(0, 6)) ? repo : undefined,
          introduced: f.introduced,
          stageA: f.introduced ? 6 : 5,
          general: GENERAL.test(all) || KNOWN_ORGS.test(site.org),
          niche: NICHE.test(all),
        },
        how,
      );
    }
  }

  if (process.env.SITES_DEBUG) {
    writeFileSync(process.env.SITES_DEBUG, stats.join('\n') + '\n');
    writeFileSync(`${process.env.SITES_DEBUG}.pages`, listed.join('\n') + '\n');
  }
  if (openedNow.length || openedBefore.length) r.remember(OPENED, [...openedBefore, ...openedNow].slice(-OPENED_MAX));
  r.note(`${list.length} sites, ${stats.length} read, ${pending.length} new pages, ${pagesOpened} opened${skippedOpened ? `, ${skippedOpened} opened by earlier runs` : ''}`);
  if (baselines) r.note(`${baselines} undated sites recorded a first baseline`);
  if (noSitemap) r.note(`${noSitemap} sites have no sitemap or feed`);
  if (unreadable) r.note(`${unreadable} sites unreadable`);
  // most sites failing means the network failed, not the sites
  if (unreadable > list.length / 2) throw new Error(`${unreadable} of ${list.length} sites could not be read`);
}
