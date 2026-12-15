// Groups that build and run their own benchmarks: Vals AI, Arena through its Hugging Face dataset, Kaggle
// Benchmarks, Fireworks Specialized Intelligence Index, LatchBio's benchmarks.bio, and Snorkel AI.
import { key, readJson, dataPath } from '../util.ts';
import { FROM, GENERAL, NICHE, humanize, githubRepo, type Reader } from './core.ts';
import { parseFeed, decode, stripTags } from './text.ts';

// Vals AI announces each new benchmark on its blog, and each post links the benchmark's page. Its robots.txt
// allows everything but three form endpoints, and the site has no terms page.
export async function vals(r: Reader) {
  const SITE = 'https://www.vals.ai';
  const posts = parseFeed(await r.text(`${SITE}/blogs/rss.xml`)).filter((p) => p.date >= FROM);
  r.read(posts.length);
  const slugs = new Map<string, string>();
  for (const p of posts) {
    const html = await r.text(p.link).catch(() => '');
    for (const m of html.matchAll(/href="(?:https:\/\/www\.vals\.ai)?\/benchmarks\/([a-z0-9][a-z0-9-]*)\/?"/g)) if (!slugs.has(m[1])) slugs.set(m[1], p.link);
  }
  for (const [slug, post] of [...slugs].slice(0, 15)) {
    const url = `${SITE}/benchmarks/${slug}`;
    const page = await r.text(url).catch(() => '');
    // "<title>Immigration Bench Leaderboard and Methodology | Vals AI</title>"
    const title = decode(page.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
    const nm = title.replace(/\s*\|\s*Vals AI\s*$/i, '').replace(/\s+(Leaderboard|Benchmark)?\s*(and|&)\s*Methodology$|\s+Leaderboard$/i, '').trim();
    if (!nm || /not found/i.test(nm)) continue;
    r.add({ key: key(nm), name: nm, title: nm, url, org: 'Vals AI', stageA: 5, general: true }, { registry: { source: 'Vals AI', url: post } });
  }
}

// Arena's terms forbid automated access to arena.ai, so the job reads only its CC BY 4.0 dataset on
// Hugging Face, where each new subset folder is a new arena or index.
export async function arena(r: Reader) {
  const REPO = 'lmarena-ai/leaderboard-dataset';
  const dirs = async (rev: string) =>
    (await r.json<{ type: string; path: string }[]>(`https://huggingface.co/api/datasets/${REPO}/tree/${rev}`)).filter((t) => t.type === 'directory').map((t) => t.path);
  const subsets = await dirs('main');
  r.read(subsets.length);
  const added = await r.fresh('arena', subsets, async () => {
    const commits = await r.json<{ id: string; date: string }[]>(`https://huggingface.co/api/datasets/${REPO}/commits/main?limit=1000`);
    const base = commits.find((c) => c.date.slice(0, 10) < FROM);
    if (!base) throw new Error(`no commit before ${FROM}`);
    return dirs(base.id);
  });
  for (const s of added) {
    const nm = `Arena ${humanize(s)}`;
    const url = `https://huggingface.co/datasets/${REPO}/tree/main/${s}`;
    r.add({ key: key(nm), name: nm, title: `${nm} (Arena leaderboard subset ${s})`, url, org: 'LMArena', stageA: 5, general: true }, { registry: { source: 'Arena', url } });
  }
  r.remember('arena', subsets);
}

// Kaggle's public API reads one benchmark's leaderboard but can't list benchmarks. So this reads the list that the
// page at kaggle.com/benchmarks loads: one request for the page and its XSRF cookie, then one request for each 200
// benchmarks, newest first, a second apart (about eight requests in all). The user chose on 2026-11-26 to read it,
// after the scan had missed Humanity's First Exam.
//
// A benchmark becomes a find when it meets the catalog's leaderboard test, five or more models on its board, or when
// an organization (Google DeepMind, Meta, Cohere Labs) published it. A community benchmark often gets its fifth model
// weeks after it opens, so the reader keeps the list of benchmarks that met the bar and reports the ones that met it
// since the last run. Benchmarks the catalog already links are known.
const KAGGLE = 'https://www.kaggle.com';
export const KAGGLE_MIN_MODELS = 5;
export interface KaggleBenchmark {
  slug?: string;
  name?: string;
  published?: boolean;
  organization?: { name?: string; slug?: string };
  ownerUser?: { userName?: string; displayName?: string };
  version?: { description?: string; leaderboardModelVersionsCount?: number; createTime?: string; publishTime?: string };
}
/** The path of a benchmark's page, "deepmind/hfe", or undefined for a draft. */
export function kagglePath(b: KaggleBenchmark): string | undefined {
  const owner = b.organization?.slug ?? b.ownerUser?.userName;
  return b.published !== false && owner && b.slug ? `${owner}/${b.slug}` : undefined;
}
/** Whether a listed benchmark meets the bar for a find. */
export function kaggleMeetsBar(b: KaggleBenchmark): boolean {
  return !!b.organization?.name || (b.version?.leaderboardModelVersionsCount ?? 0) >= KAGGLE_MIN_MODELS;
}

export async function kaggle(r: Reader) {
  const page = await r.request(`${KAGGLE}/benchmarks`);
  const cookie = page.headers.getSetCookie().map((c) => c.split(';')[0]);
  const xsrf = cookie.find((c) => /^XSRF-TOKEN=/i.test(c))?.slice('XSRF-TOKEN='.length);
  if (!xsrf) throw new Error('kaggle.com/benchmarks set no XSRF cookie');
  const list: KaggleBenchmark[] = [];
  let token: string | undefined;
  for (let i = 0; i < 20; i++) {
    if (i) await new Promise((res) => setTimeout(res, 1000));
    const res = await r.json<{ benchmarks?: KaggleBenchmark[]; nextPageToken?: string }>(`${KAGGLE}/api/i/benchmarks.BenchmarkService/ListBenchmarks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-xsrf-token': xsrf, cookie: cookie.join('; ') },
      body: JSON.stringify({ pageSize: 200, ...(token ? { pageToken: token } : {}) }),
    });
    list.push(...(res.benchmarks ?? []));
    token = res.nextPageToken || undefined;
    if (!token) break;
  }
  if (token) r.note('stopped after 20 pages of 200');
  r.read(list.length);
  const cataloged = new Set(
    readJson<{ links?: Record<string, string>; evidence?: string[] }[]>(dataPath('benchmarks.json')).flatMap((b) =>
      [...Object.values(b.links ?? {}), ...(b.evidence ?? [])].flatMap((u) => u.match(/kaggle\.com\/benchmarks\/([\w-]+\/[\w-]+)/i)?.[1].toLowerCase() ?? []),
    ),
  );
  const byPath = new Map(list.flatMap((b) => (kagglePath(b) && kaggleMeetsBar(b) ? [[kagglePath(b)!, b] as const] : [])));
  const passing = [...byPath.keys()];
  // on the first run, the benchmarks published before the window count as seen
  const published = (p: string) => byPath.get(p)!.version?.publishTime ?? byPath.get(p)!.version?.createTime ?? '';
  const added = await r.fresh('kaggle', passing, async () => passing.filter((p) => published(p).slice(0, 10) < FROM));
  for (const path of added) {
    if (cataloged.has(path.toLowerCase())) continue;
    const b = byPath.get(path)!;
    const name = b.name!.trim();
    const desc = b.version?.description ?? '';
    const url = `${KAGGLE}/benchmarks/${path}`;
    const models = b.version?.leaderboardModelVersionsCount;
    r.add(
      {
        key: key(name),
        name,
        title: [desc || name, models ? `${models} models on its Kaggle board` : ''].filter(Boolean).join('. '),
        url,
        org: b.organization?.name ?? b.ownerUser?.displayName,
        stageA: 5,
        general: GENERAL.test(`${name} ${desc}`),
        niche: NICHE.test(`${name} ${desc}`),
      },
      { registry: { source: 'Kaggle Benchmarks', url } },
    );
  }
  r.remember('kaggle', passing);
}

// Fireworks Specialized Intelligence Index: public JSON index documented via llms.txt (robots.txt Allow: /).
export const FIREWORKS_SII_MIN_RESULTS = 5;
export interface FireworksSiiBenchmark {
  id: string;
  name: string;
  url?: string;
  domain?: string;
  contributor?: string | null;
  description?: string | null;
  status?: string;
  source_url?: string | null;
  last_updated?: string | null;
  result_count?: number;
  results?: unknown[];
}
export function parseFireworksSii(data: { benchmarks?: FireworksSiiBenchmark[] }): FireworksSiiBenchmark[] {
  return (data.benchmarks ?? []).filter((b) => {
    if (!b.id || !b.name?.trim()) return false;
    if (b.status && b.status !== 'published') return false;
    const count = b.result_count ?? (Array.isArray(b.results) ? b.results.length : 0);
    return count >= FIREWORKS_SII_MIN_RESULTS;
  });
}
export async function fireworksSii(r: Reader) {
  const API = 'https://fireworks.ai/specialized-intelligence-index/api/index.json';
  const data = await r.json<{ benchmarks?: FireworksSiiBenchmark[] }>(API, { timeout: 60_000 });
  const list = parseFireworksSii(data);
  r.read(data.benchmarks?.length ?? 0);
  const ids = list.map((b) => b.id);
  const byId = new Map(list.map((b) => [b.id, b]));
  const added = await r.fresh('fireworksSii', ids, async () => []);
  for (const id of added) {
    const b = byId.get(id)!;
    const name = b.name.trim();
    const siiUrl = b.url || `https://fireworks.ai/specialized-intelligence-index/benchmarks/${b.id}`;
    const url = b.source_url?.trim() || siiUrl;
    const desc = b.description?.trim() ?? '';
    const repo = githubRepo(b.source_url ?? '');
    r.add(
      {
        key: key(name),
        name,
        title: desc.slice(0, 160) || name,
        url,
        org: b.contributor?.trim() || undefined,
        repo,
        introduced: true,
        stageA: 5,
        general: true,
        niche: NICHE.test(`${name} ${desc}`),
      },
      { registry: { source: 'Fireworks SII', url: siiUrl } },
    );
  }
  r.remember('fireworksSii', ids);
}

// LatchBio benchmarks.bio: single public JSON listing biology and biosecurity benchmarks (robots.txt Allow: /).
export interface BenchmarksBioEntry {
  id: string;
  label?: string;
  description?: string;
  canonicalUrl?: string;
  assessment?: string;
}
export function parseBenchmarksBio(data: { benchmarks?: BenchmarksBioEntry[] }): BenchmarksBioEntry[] {
  return (data.benchmarks ?? []).filter((b) => !!(b.id && (b.label?.trim() || b.id.trim())));
}
export async function benchmarksBio(r: Reader) {
  const API = 'https://benchmarks.bio/results/v1/latest.json';
  const data = await r.json<{ benchmarks?: BenchmarksBioEntry[] }>(API, { timeout: 45_000 });
  const list = parseBenchmarksBio(data);
  r.read(list.length);
  const ids = list.map((b) => b.id);
  const byId = new Map(list.map((b) => [b.id, b]));
  const added = await r.fresh('benchmarksBio', ids, async () => []);
  for (const id of added) {
    const b = byId.get(id)!;
    const name = (b.label ?? b.id).trim();
    const url = b.canonicalUrl?.trim() || `https://benchmarks.bio/${b.id}`;
    const desc = b.description?.trim() ?? '';
    r.add(
      {
        key: key(name),
        name,
        title: desc.slice(0, 160) || name,
        url,
        org: 'LatchBio',
        introduced: true,
        stageA: 5,
        general: true,
        niche: false,
      },
      { registry: { source: 'benchmarks.bio', url } },
    );
  }
  r.remember('benchmarksBio', ids);
}

// Snorkel AI WordPress REST API for its benchmark custom post type (allowed by snorkel.ai/robots.txt).
export interface SnorkelWpPost {
  id: number | string;
  slug?: string;
  link?: string;
  date?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
}
export function parseSnorkelWp(posts: SnorkelWpPost[]): { id: string; name: string; url: string; excerpt: string; date: string }[] {
  const out: { id: string; name: string; url: string; excerpt: string; date: string }[] = [];
  for (const p of posts) {
    const name = decode(stripTags(p.title?.rendered ?? '')).replace(/\s+/g, ' ').trim();
    const url = p.link?.trim() ?? '';
    if (!name || !url) continue;
    const excerpt = decode(stripTags(p.excerpt?.rendered ?? '')).replace(/\s+/g, ' ').trim();
    out.push({ id: String(p.id), name, url, excerpt, date: (p.date ?? '').slice(0, 10) });
  }
  return out;
}
export async function snorkelWp(r: Reader) {
  const API = 'https://snorkel.ai/wp-json/wp/v2/benchmark?per_page=100&_fields=id,slug,link,date,modified,title,excerpt';
  const raw = await r.json<SnorkelWpPost[]>(API, { timeout: 45_000 });
  const list = parseSnorkelWp(raw);
  r.read(list.length);
  const ids = list.map((p) => p.id);
  const byId = new Map(list.map((p) => [p.id, p]));
  const added = await r.fresh('snorkelWp', ids, async () => []);
  for (const id of added) {
    const p = byId.get(id)!;
    r.add(
      {
        key: key(p.name),
        name: p.name,
        title: p.excerpt.slice(0, 160) || p.name,
        url: p.url,
        org: 'Snorkel AI',
        introduced: true,
        stageA: 6,
        general: true,
        niche: NICHE.test(`${p.name} ${p.excerpt}`),
      },
      { curated: { source: 'Snorkel AI', url: p.url } },
    );
  }
  r.remember('snorkelWp', ids);
}

// Polaris Hub (polarishub.io): public API listing drug discovery, chemistry, and biology benchmarks.
// Filtered to featured/certified benchmarks so single narrow assays do not flood the daily queue.
export interface PolarisBenchmark {
  id: string;
  name?: string;
  slug?: string;
  description?: string | null;
  isFeatured?: boolean;
  isCertified?: boolean;
  owner?: { slug?: string } | null;
}
export function parsePolarisBenchmarks(data: { data?: PolarisBenchmark[] }): { id: string; name: string; org: string; url: string; desc: string }[] {
  const out: { id: string; name: string; org: string; url: string; desc: string }[] = [];
  for (const b of data.data ?? []) {
    if (!b.id || !b.name?.trim() || (!b.isFeatured && !b.isCertified)) continue;
    const owner = b.owner?.slug?.trim() || 'polaris';
    const slug = b.slug?.trim() || b.name.trim();
    out.push({ id: b.id, name: b.name.trim(), org: owner, url: `https://polarishub.io/benchmarks/${owner}/${slug}`, desc: (b.description ?? '').trim() });
  }
  return out;
}
export async function polarisBio(r: Reader) {
  const raw = await r.json<{ data?: PolarisBenchmark[] }>('https://polarishub.io/api/v1/benchmark?limit=100', { timeout: 30_000 });
  const list = parsePolarisBenchmarks(raw);
  r.read(raw.data?.length ?? 0);
  const byId = new Map(list.map((b) => [b.id, b]));
  const ids = [...byId.keys()];
  for (const id of await r.fresh('polarisBio', ids)) {
    const b = byId.get(id)!;
    r.add(
      { key: key(b.name), name: b.name, title: b.desc.slice(0, 160) || b.name, url: b.url, org: b.org, stageA: 5, general: GENERAL.test(`${b.name} ${b.desc}`), niche: NICHE.test(b.desc) },
      { feed: 'Polaris Hub' },
    );
  }
  r.remember('polarisBio', ids);
}

// EvalAI public challenge directory: filtered strictly to general AI/LLM/VLM/agent benchmarks.
export interface EvalAiChallenge {
  id: number | string;
  title?: string;
  short_description?: string | null;
  start_date?: string | null;
  creator?: { team_name?: string } | null;
}
export function parseEvalAi(data: { results?: EvalAiChallenge[] }): { id: string; name: string; org?: string; url: string; desc: string; date: string }[] {
  const out: { id: string; name: string; org?: string; url: string; desc: string; date: string }[] = [];
  for (const c of data.results ?? []) {
    const title = (c.title ?? '').trim();
    const desc = stripTags(c.short_description ?? '').trim();
    const text = `${title} ${desc}`;
    if (!c.id || !title || !GENERAL.test(text) || NICHE.test(text)) continue;
    out.push({
      id: String(c.id),
      name: title,
      org: c.creator?.team_name?.trim() || undefined,
      url: `https://eval.ai/web/challenges/challenge-page/${c.id}/overview`,
      desc,
      date: (c.start_date ?? '').slice(0, 10),
    });
  }
  return out;
}
export async function evalAi(r: Reader) {
  const raw = await r.json<{ results?: EvalAiChallenge[] }>('https://eval.ai/api/challenges/challenge/all/approved/all?page_size=100', { timeout: 30_000 });
  const list = parseEvalAi(raw);
  r.read(raw.results?.length ?? 0);
  const byId = new Map(list.map((c) => [c.id, c]));
  const ids = [...byId.keys()];
  for (const id of await r.fresh('evalAi', ids)) {
    const c = byId.get(id)!;
    r.add(
      { key: key(c.name), name: c.name, title: c.desc.slice(0, 160) || c.name, url: c.url, org: c.org, stageA: 5, general: true, niche: false },
      { feed: 'EvalAI' },
    );
  }
  r.remember('evalAi', ids);
}

// Codabench public benchmark competitions API: filtered to published general-AI benchmarks with active participation.
export interface CodabenchComp {
  id: number | string;
  title?: string;
  description?: string | null;
  owner_display_name?: string | null;
  participants_count?: number;
  published?: boolean;
}
export function parseCodabench(data: { results?: CodabenchComp[] }, minParticipants = 15): { id: string; name: string; org?: string; url: string; desc: string }[] {
  const out: { id: string; name: string; org?: string; url: string; desc: string }[] = [];
  for (const c of data.results ?? []) {
    const title = (c.title ?? '').trim();
    const desc = stripTags(c.description ?? '').trim();
    const text = `${title} ${desc}`;
    if (!c.id || !title || c.published === false || (c.participants_count ?? 0) < minParticipants) continue;
    if (!GENERAL.test(text) || NICHE.test(text)) continue;
    out.push({
      id: String(c.id),
      name: title,
      org: c.owner_display_name?.trim() || undefined,
      url: `https://www.codabench.org/competitions/${c.id}/`,
      desc,
    });
  }
  return out;
}
export async function codabench(r: Reader) {
  const raw = await r.json<{ results?: CodabenchComp[] }>('https://www.codabench.org/api/competitions/public/?page_size=100', { timeout: 30_000 });
  const list = parseCodabench(raw);
  r.read(raw.results?.length ?? 0);
  const byId = new Map(list.map((c) => [c.id, c]));
  const ids = [...byId.keys()];
  for (const id of await r.fresh('codabench', ids)) {
    const c = byId.get(id)!;
    r.add(
      { key: key(c.name), name: c.name, title: c.desc.slice(0, 160) || c.name, url: c.url, org: c.org, stageA: 5, general: true, niche: false },
      { feed: 'Codabench' },
    );
  }
  r.remember('codabench', ids);
}
