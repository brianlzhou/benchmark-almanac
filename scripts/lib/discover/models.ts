// Model discovery: readers that find new models for the review queue in data/discovered-models.json, and
// the helpers they share. scripts/discover-models.ts runs them.
//
// Each reader uses an official API or feed:
//   - Hugging Face: new repos from the accounts of the labs we catalog, and Hugging Face's trending list
//   - AINews: launch wording in the daily recap that names a model
//   - Bluesky: first-person launch posts ("we're releasing ...") that name a model
//   - leaderboards: a board name with no model record that newly appears on two or more boards
// OpenRouter has no reader: its terms (section 7.5) forbid automated copying of any information on its site
// or service.
import { key } from '../util.ts';
import { names, TODAY, type Reader } from './core.ts';
import { stripTags, parseFeed } from './text.ts';
import { BLOGS } from './labs.ts';

export type Kind = 'hf-lab' | 'hf-trending' | 'ainews' | 'bluesky' | 'boards' | 'lab-post';
export interface ModelSource {
  source: string;
  kind: Kind;
  url: string;
  /** The lab post's own date. Earlier mentions keep their original discovery dates. */
  published?: string;
}
export interface ModelFind {
  key: string;
  name: string;
  url: string;
  first: string;
  last: string;
  /** The maker as the source names it: a Hugging Face account or a poster's display name. */
  org?: string;
  /** The maker's id in data/labs.json, when it is a lab we know. */
  lab?: string;
  /** When the source first published the model. */
  created?: string;
  /** Billions of parameters, from Hugging Face's safetensors count. */
  params?: number;
  /** Hugging Face likes, a sign that people use the model. */
  likes?: number;
  weights?: 'open';
  license?: string;
  sources: ModelSource[];
  score: number;
}
export type Found = Partial<ModelFind> & { name: string; url: string };

/** The handle each model reader runs with. */
export interface ModelReader {
  r: Reader;
  from: string;
  add(f: Found, s: ModelSource): void;
  /** True when the name already belongs to a model in data/models.json. */
  known(name: string): boolean;
  /** The lab id for a maker's name or Hugging Face account. */
  labOf(org: string | undefined): string | undefined;
  /** Hugging Face accounts of the labs we catalog. */
  hfAccounts: string[];
  /** Name keys from the last run, by list. */
  seen: Record<string, string[]>;
  /** Milliseconds to wait before each page of a lab's site. One second when left out. */
  pause?: number;
  /** The finds so far, by name key. */
  finds: Map<string, ModelFind>;
}

/** A model's name key. Repo spellings ("Ripple-65B-Preview") and prose ("Ripple-65B Preview") share it. */
export const modelKey = (name: string) => key(name.replace(/^[\w.-]+\//, ''));

// repackaged copies: quantized files, merges, uncensored edits, adapters, and app bundles
const REPACK = /(GGUF|AWQ|GPTQ|EXL[23]|NVFP4|MXFP\d|FP8|FP4|INT[48]|W4A16|W8A8|BF16|bnb|MLX|ONNX|abliterat|obliterat|uncensor|heretic|LoRA|comfy|quantized|[-_]merge[sd]?\b|eagle|draft|DFlash|DSpine|speculat|-Base$|-base$|-Base-)/i;
export const isRepack = (repo: string) => REPACK.test(repo.split('/').pop() ?? repo);
// research artifacts that labs publish beside their models: training checkpoints, stages, exports and robot task fine-tunes
const ARTIFACT = /checkpoint|[-_]stage\d|[-_]export|supplemental|[-_]s\d+$|LIBERO|RoboCasa|RoboTwin|LeRobot|ablation/i;

/** Another account's model a repo builds on, from Hugging Face's base_model tags. A lab's own base does not count. */
export function derivedFrom(tags: string[] | undefined, author: string): string | undefined {
  for (const t of tags ?? []) {
    const m = t.match(/^base_model:(?:(?:finetune|quantized|adapter|merge):)?([\w.-]+)\/([\w.-]+)$/);
    if (m && m[1].toLowerCase() !== author.toLowerCase()) return `${m[1]}/${m[2]}`;
  }
  return undefined;
}

/** True when Hugging Face calls a repo only a quantized copy or an adapter of its base, so it holds no model of its own. */
export function onlyRepacks(tags: string[] | undefined): boolean {
  const kinds = (tags ?? []).flatMap((t) => t.match(/^base_model:(finetune|quantized|adapter|merge):/)?.[1] ?? []);
  return kinds.length > 0 && kinds.every((k) => k === 'quantized' || k === 'adapter');
}

// task types the almanac does not track: embedders, classifiers, detectors and segmenters
const UNTRACKED = new Set([
  'feature-extraction',
  'sentence-similarity',
  'text-ranking',
  'text-classification',
  'token-classification',
  'fill-mask',
  'image-classification',
  'image-feature-extraction',
  'object-detection',
  'image-segmentation',
  'mask-generation',
  'depth-estimation',
  'zero-shot-classification',
  'zero-shot-image-classification',
  'zero-shot-object-detection',
  'tabular-classification',
  'tabular-regression',
  'time-series-forecasting',
  'voice-activity-detection',
  'audio-classification',
]);

// A model name in a lab's own family, published by another account, is a fine-tune or a copy ("Qwen3.8-27B-Longbook").
const FAMILIES: [RegExp, string[]][] = [
  [/qwen/i, ['qwen']],
  [/llama/i, ['meta-llama', 'meta-models', 'facebook']],
  [/gemma/i, ['google']],
  [/mistral|ministral|magistral|devstral/i, ['mistralai']],
  [/deepseek/i, ['deepseek-ai']],
  [/kimi/i, ['moonshotai']],
  [/\bglm/i, ['zai-org', 'thudm']],
  [/minimax/i, ['minimaxai']],
  [/\bphi-?\d/i, ['microsoft']],
  [/nemotron/i, ['nvidia']],
  [/olmo/i, ['allenai']],
  [/granite/i, ['ibm-granite']],
  [/\blfm\d/i, ['liquidai']],
  [/\bflux/i, ['black-forest-labs']],
  [/gpt-oss/i, ['openai']],
];
/** True when a repo's name puts it in another lab's model family. */
export const otherFamily = (repo: string, author: string) =>
  FAMILIES.some(([re, owners]) => re.test(repo) && !owners.includes(author.toLowerCase()));

const VERB = /\b(?:introduc|releas|launch|unveil|announc|open[- ]sourc|debut|ship)\w*/i;
const MODEL_WORD = /\b(?:models?|weights|open[- ]weights?|parameters|checkpoints?|LLMs?|VLMs?)\b/i;
// a release that has not happened: rumors, leaks and teasers
const NOT_YET = /\b(?:rumou?r|unconfirmed|reportedly|leak|coming soon|upcoming|expected to|next week|teas(?:e|er|ing)|will (?:release|launch|ship)|plans to)\w*/i;
// a model name: capitalized words with a version number or a size ("SWE-2 Flash", "Ripple-65B Preview", "Beam 1.0")
const MODEL_NAME = /\b([A-Z][\w.+’'-]*(?:[ ](?:[A-Z][\w.+-]*|v?\d[\w.+-]*)){0,3})/g;
// words that start a capitalized run but never a model name, and hardware that looks like one
const NOT_NAME = /^(?:The|This|That|These|Those|Our|We|In|On|At|For|With|And|But|Today|Yesterday|A|An|It|Its|They|Their|Section|Table|Figure|Fig|Import AI|Part|Episode|Issue|Day|Week|Version|Series|Round|Season|Phase|Step|Level|Top|CVE|ISO|COVID|Python|Windows|iOS|Android|macOS)\b|^(?:NVIDIA |AMD |Google )?(?:[HB]\d{3}|GB\d{3}|MI\d{3}[A-Z]?|A100|TPU ?v?\d+\w*|Blackwell|Hopper|Rubin)\b|^(?:Q[1-4]|FY)\d*\b/;
// labels that carry a number but name no model: sizes ("A52B"), quantizations ("IQ2_XXS", "GB 4-bit") and licenses
const LABEL = /^(?:A?\d+(?:\.\d+)?[BKMT]|I?Q\d\w*)$|\d-bit\b|^(?:Apache|CC[- ]BY|GPL|LGPL|AGPL|BSD|MPL)\b/;
// Release announcements can name a license or a benchmark alongside the model.
// Exact phrases leave other video models, editions and license-like names alone.
const NON_MODEL_PHRASES = new Set(['Open-source Apache 2.0', 'OpenMDW 1.1', 'AA-Video-T2V v2.1', 'AA-Video-I2V v2.1']);

// AINews headlines capitalize launch verbs. Without a break, "Releases Muse Glimmer 1.5" becomes a name.
const HEADLINE_VERB = /(?<!\S)(?:Releases|Launches|Introduces|Announces|Unveils|Debuts|Ships|Open-sources)(?= [A-Z])/g;

/** Retire an old headline only when its corrected name is cataloged. Keep independent evidence. */
export function newsLabelOnly({ name, sources }: Pick<ModelFind, 'name' | 'sources'>, known?: ModelReader['known']) {
  if (!sources.length || !sources.every((s) => s.kind === 'ainews')) return false;
  return NON_MODEL_PHRASES.has(name) || (name.search(HEADLINE_VERB) === 0 && !!known?.(name.slice(name.indexOf(' ') + 1)));
}

const LEAD_VERB = /^(?:Introducing|Releasing|Announcing|Launching|Meet|New|Open-sourcing)\s+/;

// the maker in press wording: "Google DeepMind introduced Genie 4", "MiniMaxAI released MiniMax-M3.1-Flash"
const maker = (sentence: string, name: string) =>
  sentence.match(new RegExp(String.raw`([A-Z][\w&.-]+(?:\s[A-Z][\w&.-]+){0,2})\s+(?:has\s+|have\s+|just\s+)?(?:introduc|releas|launch|unveil|announc|open[- ]sourc|debut|ship)\w*\s+(?:its\s+|their\s+|the\s+|a\s+)?${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\b`))?.[1];

export interface Mention {
  name: string;
  /** The maker the sentence gives: "Reflection's Beam 1.0". */
  org?: string;
}

/**
 * Model names in prose that announces a release. A sentence counts when it has launch wording and a model word
 * and is not a rumor. A name counts when it carries a version or a size ("SWE-2 Flash"). Benchmark names, copies
 * and labels such as "BF16" are left out.
 */
export function modelMentions(text: string): Mention[] {
  const out = new Map<string, Mention>();
  for (const sentence of text.split(/(?<=[.!?])\s+|\n+/)) {
    if (!VERB.test(sentence) || !MODEL_WORD.test(sentence) || NOT_YET.test(sentence)) continue;
    for (const m of sentence.matchAll(MODEL_NAME)) {
      const raw = m[1].replace(LEAD_VERB, '');
      const org = raw.match(/^([\w.-]+(?: [A-Z][\w.-]+)?)[’']s /)?.[1];
      const n = raw
        .replace(/^(?:[\w.-]+(?: [A-Z][\w.-]+)?[’']s )+/, '')
        .replace(/[’']s$/, '')
        .replace(/[.,:;!?-]+$/, '')
        .trim();
      if (!/\d/.test(n) || /^\d/.test(n) || n.length < 3 || n.length > 40) continue;
      if (NOT_NAME.test(n) || LABEL.test(n) || NON_MODEL_PHRASES.has(n) || isRepack(n) || names(n).length) continue;
      if (!out.has(n)) out.set(n, { name: n, org: org ?? maker(sentence, n) });
    }
  }
  return [...out.values()];
}
export const modelNames = (text: string) => modelMentions(text).map((m) => m.name);

// ---- Hugging Face ------------------------------------------------------------------------------------
interface HfModel {
  id: string;
  author?: string;
  createdAt?: string;
  lastModified?: string;
  pipeline_tag?: string;
  tags?: string[];
  trendingScore?: number;
  likes?: number;
  safetensors?: { total?: number };
  cardData?: { license?: string; license_name?: string };
}
const EXPAND = ['createdAt', 'lastModified', 'pipeline_tag', 'tags', 'safetensors', 'cardData', 'trendingScore', 'likes'].map((e) => `expand[]=${e}`).join('&');

/**
 * A Hugging Face repo as a find, or nothing when it is a copy, another account's fine-tune or an untracked task.
 *
 * A cataloged lab's own model counts even when it is post-trained from another lab's base. Prime Intellect trained
 * INTELLECT-4 (2026-12-18) from DeepSeek-V4-Flash-Base, and this reader dropped it until 2026-12-28.
 */
function hfFind(m: HfModel, lab: boolean): Found | undefined {
  const [author, repo] = m.id.split('/');
  if (!repo || isRepack(m.id) || ARTIFACT.test(repo) || UNTRACKED.has(m.pipeline_tag ?? '')) return undefined;
  const base = derivedFrom(m.tags, author);
  if (lab ? base && onlyRepacks(m.tags) : base || otherFamily(repo, author)) return undefined;
  const total = m.safetensors?.total;
  const license = m.cardData?.license_name ?? m.cardData?.license;
  return {
    name: repo,
    url: `https://huggingface.co/${m.id}`,
    org: author,
    created: m.createdAt?.slice(0, 10),
    params: total ? Math.round(total / 1e8) / 10 : undefined,
    likes: m.likes,
    weights: 'open',
    license: typeof license === 'string' ? license : undefined,
  };
}

/**
 * New repos from the Hugging Face accounts of the labs we catalog, once 25 people have liked one. Big labs also
 * publish many research artifacts, and likes tell a release from those within a day or two.
 *
 * A lab can make a repo months before launch and keep it private: Google made google/cellgemma-e4b in September
 * 2026 and opened it on 2026-12-01. Its creation date is old, so the account's recently changed repos are read too,
 * and one we have never listed counts as new. The first run of an account only records what it lists.
 */
export async function hfLabs(x: ModelReader) {
  const list = (org: string, sort: string) =>
    x.r.json<HfModel[]>(`https://huggingface.co/api/models?author=${encodeURIComponent(org)}&sort=${sort}&direction=-1&limit=20&${EXPAND}`).catch((e: Error) => {
      x.r.note(`${org}: ${e.message}`);
      return [] as HfModel[];
    });
  for (const org of x.hfAccounts) {
    const made = await list(org, 'createdAt');
    x.r.read();
    for (const m of made) {
      if ((m.createdAt ?? '').slice(0, 10) < x.from) break;
      if ((m.likes ?? 0) < 25) continue;
      const f = hfFind(m, true);
      if (f) x.add(f, { source: `Hugging Face (${org})`, kind: 'hf-lab', url: f.url });
    }
    await new Promise((r) => setTimeout(r, 200));
    const changed = await list(org, 'lastModified');
    const k = `hf:${org}`;
    const prev = x.seen[k] ? new Set(x.seen[k]) : null;
    for (const m of changed) {
      if (!prev || prev.has(m.id) || (m.createdAt ?? '').slice(0, 10) >= x.from) continue;
      if ((m.lastModified ?? '').slice(0, 10) < x.from || (m.likes ?? 0) < 25) continue;
      const f = hfFind(m, true);
      if (f) x.add({ ...f, created: m.lastModified?.slice(0, 10) }, { source: `Hugging Face (${org})`, kind: 'hf-lab', url: f.url });
    }
    // every repo either list has shown, newest last, so an old repo that changes later is not news
    x.seen[k] = [...new Set([...(x.seen[k] ?? []), ...made.map((m) => m.id), ...changed.map((m) => m.id)])].slice(-500);
    await new Promise((r) => setTimeout(r, 200));
  }
}

/** Hugging Face's trending list: repos made in the last 45 days. Ripple-65B Preview ranked 61st on launch day. */
export async function hfTrending(x: ModelReader) {
  const list = await x.r.json<HfModel[]>(`https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=150&${EXPAND}`);
  x.r.read(list.length);
  const since = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10);
  list.forEach((m, i) => {
    if ((m.createdAt ?? '').slice(0, 10) < since) return;
    const f = hfFind(m, !!x.labOf(m.id.split('/')[0]));
    if (f) x.add(f, { source: `Hugging Face trending (#${i + 1})`, kind: 'hf-trending', url: f.url });
  });
}

// ---- AINews ------------------------------------------------------------------------------------------
/** Models that AINews's daily recap says launched. Each bullet is read on its own. */
export async function ainewsModels(x: ModelReader) {
  const xml = await x.r.text('https://latent.space/feeds/news.xml');
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1];
    const date = new Date((it.match(/<pubDate>([^<]+)<\/pubDate>/) ?? [])[1] ?? '').toISOString().slice(0, 10);
    if (date < x.from) continue;
    x.r.read();
    const link = (it.match(/<link>([^<]+)<\/link>/) ?? [])[1] ?? 'https://latent.space/news';
    // the Reddit recap and the sections after it are mostly community fine-tunes, leaks and speculation
    const full = (it.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/) ?? [])[1] ?? '';
    const cut = full.search(/AI Reddit Recap/i);
    const html = cut > 0 ? full.slice(0, cut) : full;
    for (const li of html.matchAll(/<li[^>]*>([\s\S]*?)(?=<li[\s>]|<\/li>)/g)) {
      const text = stripTags(li[1]).replace(HEADLINE_VERB, (verb) => verb.toLowerCase());
      if (/\(Activity: \d+\)/.test(text)) continue;
      for (const { name, org } of modelMentions(text)) {
        // the maker: "Reflection's Beam 1.0", or a family the lab names its models after ("Qwen4-Max")
        const maker = org ?? name.match(/^[A-Za-z]+/)?.[0];
        x.add({ name, url: link, created: date, org: x.labOf(maker) ? maker : undefined }, { source: 'AINews', kind: 'ainews', url: link });
      }
    }
  }
}

// ---- Bluesky -----------------------------------------------------------------------------------------
const QUERIES = ['open weights', 'open-weight model', 'releasing model', 'introducing model', 'new model release'];
// accounts that repost X posts: their text is X's, which we do not take
const MIRROR = /extwitter|twitter|xchatter|\.mir-|mir-rt|bird\.makeup|nitter|xcancel/i;
// the maker's own announcement: "we're releasing", "today we're open-sourcing", "Introducing ..."
const OWN = /\b(?:we(?:'|’)re|we are|we|today we(?:'|’)re)\s+(?:\w+\s+){0,2}?(?:releas|introduc|launch|open[- ]sourc|shipping)|^\s*introducing\b/i;
interface Post {
  uri: string;
  likeCount?: number;
  author: { handle: string; displayName?: string };
  record: { text?: string; createdAt?: string };
}

/** First-person launch posts on Bluesky that name a model. */
export async function blueskyModels(x: ModelReader) {
  const posts = new Map<string, Post>();
  for (const q of QUERIES) {
    // the search API refuses bursts (HTTP 403), so requests go one every 1.5 s
    await new Promise((r) => setTimeout(r, 1500));
    const u = new URL('https://api.bsky.app/xrpc/app.bsky.feed.searchPosts');
    u.search = new URLSearchParams({ q, limit: '100', sort: 'latest', since: `${x.from}T00:00:00Z` }).toString();
    const d = await x.r.json<{ posts?: Post[] }>(u.toString()).catch((e: Error) => {
      if (x.r.signal.aborted || !/HTTP 403/.test(e.message)) throw e;
      x.r.note(`refused: ${q}`);
      return {} as { posts?: Post[] };
    });
    for (const p of d.posts ?? []) posts.set(p.uri, p);
  }
  x.r.read(posts.size);
  for (const p of posts.values()) {
    const text = p.record.text ?? '';
    if (MIRROR.test(p.author.handle) || !OWN.test(text)) continue;
    // a lab we know, or a post that people noticed: anyone can claim a release
    if (!x.labOf(p.author.displayName) && (p.likeCount ?? 0) < 10) continue;
    const url = `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split('/').pop()}`;
    for (const name of modelNames(text)) x.add({ name, url, org: p.author.displayName, created: p.record.createdAt?.slice(0, 10) }, { source: 'Bluesky', kind: 'bluesky', url });
  }
}

// ---- labs' own sites -----------------------------------------------------------------------------------
/**
 * Labs that launch models on their own sites before Hugging Face, AINews or Bluesky carry them: Thinking Machines'
 * Inkling 2 Small, Cognition's SWE-2 Flash and Ricursive's Ripple-65B Preview all did in one week of November 2026.
 * Each list is a feed, a sitemap or a news index page. Every site's robots.txt allows these paths. Thinking
 * Machines' terms allow automated reading at a human pace, Cognition's say nothing on it, Ricursive publishes none,
 * and Reflection signals use=reference. Google, Google DeepMind, Mistral and Ai2 come from the benchmark scan's
 * feed list (labs.ts). OpenAI's post pages refuse scripts, so only its news feed is read.
 */
interface LabSite {
  lab: string;
  list: string;
  kind: 'feed' | 'sitemap' | 'index';
  /** Which URLs in a sitemap or index are posts. */
  path?: RegExp;
  /** False when the site's post pages refuse scripts. The reader then uses the feed's own title and summary. */
  pages?: false;
}
const TM_BLOG = 'https://thinkingmachines.ai/blog/';
export const LAB_SITES: LabSite[] = [
  { lab: 'Thinking Machines', list: 'https://thinkingmachines.ai/news/', kind: 'index', path: /^\/news\/[\w-]+\/$/ },
  { lab: 'Thinking Machines', list: TM_BLOG, kind: 'index', path: /^\/blog\/[\w-]+\/$/ },
  { lab: 'Cognition', list: 'https://cognition.com/sitemap.xml', kind: 'sitemap', path: /\/blog\/[\w-]+$/ },
  { lab: 'Ricursive Intelligence', list: 'https://www.ricursive.com/sitemap.xml', kind: 'sitemap', path: /ricursive\.com\/(?!careers\b)[\w-]+(?:\/[\w-]+)?$/ },
  { lab: 'Reflection', list: 'https://reflection.ai/sitemap.xml', kind: 'sitemap', path: /\/(?:blog|newsroom)\/[\w-]+$/ },
  // OpenAI's robots.txt allows the feed, and its post pages refuse scripts. GPT-6.3 Astra (2026-12-11) was missed
  // for a day because no reader watched OpenAI's own news.
  { lab: 'OpenAI', list: 'https://openai.com/news/rss.xml', kind: 'feed', pages: false },
  // Meta's newsroom allows every agent in robots.txt and offers an llms.txt index, and its feed carries each post in
  // full, so no page is opened. ai.meta.com's robots.txt forbids automated collection, so it is not read. Muse Image 2
  // and Muse Video 2 (2026-12-15) reached the catalog by hand because no reader watched Meta's own news.
  { lab: 'Meta', list: 'https://about.fb.com/news/feed/', kind: 'feed', pages: false },
  ...BLOGS.map((b) => ({ lab: b.lab, list: b.feed, kind: 'feed' as const })),
];

interface LabPost {
  url: string;
  title?: string;
  date?: string;
  published?: string;
  /** The text a feed gives for the post. */
  summary?: string;
}
/** The posts a list names, with a title and a date when it gives them. */
export function postsOf(site: LabSite, text: string): LabPost[] {
  if (site.kind === 'feed') return parseFeed(text).map((p) => ({ url: p.link, title: p.title, date: p.date, published: p.published, summary: stripTags(p.html ?? '').trim() || undefined }));
  if (site.kind === 'sitemap')
    return [...text.matchAll(/<url>([\s\S]*?)<\/url>/g)]
      .map((m) => ({ url: m[1].match(/<loc>\s*([^<\s]+)\s*<\/loc>/)?.[1] ?? '', date: m[1].match(/<lastmod>(\d{4}-\d\d-\d\d)/)?.[1] }))
      .filter((p) => p.url && (!site.path || site.path.test(p.url)));
  const base = new URL(site.list);
  return [...text.matchAll(/<a\b[^>]*href="([^"#?]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    .filter((m) => !site.path || site.path.test(m[1]))
    .map((m) => ({
      url: new URL(m[1], base).href,
      title: stripTags(m[2].match(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/i)?.[1] ?? m[2]).trim() || undefined,
      date: m[2].match(/<time\b[^>]*datetime="(\d{4}-\d\d-\d\d)/)?.[1],
    }));
}

const LAUNCH_TITLE = /^(?:introducing|announcing|meet|releasing|launching|presenting)\s+(?:the\s+|our\s+)?(.+)$/i;
/**
 * The model a launch post names: "Introducing Inkling 2 Small", "Inkling: Our Open-Weights Model", or failing that
 * the first model its opening paragraphs say they release. The page must talk about a model, and the name must
 * carry a version or size unless the title or the lead calls it a model. A title that launches two models
 * ("Introducing Gemini 4 Live & Gemini 4 Live Translate") gives the first.
 */
export function launchedModel(title: string, lead: string): string | undefined {
  if (!MODEL_WORD.test(lead)) return undefined;
  const t = title.replace(/\s*[|–—]\s*[^|–—]*$/, '').trim();
  const intro = t.match(LAUNCH_TITLE)?.[1];
  // A program can be the headline while its first model is named only in the announcement.
  const offer = lead.match(/(?:^|[.!?]\s+)The first model we(?:['’]re| are) making available through ([A-Z][\w-]*) is (GPT-[A-Z][a-z]{1,23})\s*(?:[.!?](?:\s|$)|$)/);
  if (offer && intro === `OpenAI ${offer[1]}`) return offer[2];
  const colon = t.match(/^([^:]{2,40}):\s*(.+)$/);
  const head = colon?.[1].trim();
  // "CellGemma: Predicting cell responses…" says model only in the lead: "we're releasing CellGemma, our open model"
  const saidModel = (n: string) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:,| is| was)\\s+(?:a|an|our|the|its)\\s+(?:[\\w-]+\\s+){0,4}models?\\b`, 'i').test(lead);
  const called = !!head && saidModel(head);
  // "Introducing Gemini Titanium for frontier cyber defense" names a model with no version, and its lead says
  // "Gemini Titanium is our frontier cybersecurity model": the name is the title's leading capitalized words that
  // the lead calls a model. Gemini Titanium (2026-12-16) was missed without this.
  const saidPrefix = (n: string) => {
    const words = n.split(/\s+/);
    let k = 0;
    while (k < words.length && /^[A-Z0-9]/.test(words[k])) k++;
    for (; k >= 1; k--) if (saidModel(words.slice(0, k).join(' '))) return words.slice(0, k).join(' ');
    return undefined;
  };
  let name = intro?.replace(/[:,]\s.*$/, '').replace(/\s+(?:&|and)\s.*$/, '').trim() ?? (colon && (MODEL_WORD.test(colon[2]) || called) ? head : undefined);
  if (name && !/\d/.test(name) && !MODEL_WORD.test(t) && !called) name = intro ? saidPrefix(name) : undefined;
  if (name && (name.length > 40 || NOT_NAME.test(name) || LABEL.test(name) || names(name).length)) name = undefined;
  return name ?? (VERB.test(t) || intro ? modelMentions(lead.slice(0, 2000))[0]?.name : undefined);
}

/** The titles a post page gives, most specific first: og:title, the h1, the title tag, then the list's own title. */
export function pageTitles(html: string, listed?: string): string[] {
  const found = [html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)?.[1], html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1], html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1], listed];
  return [...new Set(found.map((t) => plainHyphens(stripTags(t ?? '')).trim()).filter(Boolean))];
}

// "GPT‑6.3 Astra" in OpenAI's feed uses a non-breaking hyphen, which no model record does
const plainHyphens = (s: string) => s.replace(/[\u2010\u2011]/g, '-');
// a post that opens in the first person: "We're launching Gemini Transcribe Live 1 and Gemini Transcribe 1"
const WE_LAUNCH = /\b(?:we(?:'|’)re|we are|we(?:'|’)ve|we have|today,? we)\s+(?:\w+\s+){0,2}(?:introduc|launch|releas|announc|open[- ]sourc)\w*/i;

/**
 * The models a launch post names. Each title is tried in turn, since a headline can name no model when the page's
 * title tag does ("Accurate, robust transcription for real-world audio" against "Gemini Transcribe 1: Higher-accuracy
 * AI speech-to-text"). When no title names one, a lead that opens by launching a model in the first person gives
 * it. A joint launch adds the sibling its opening names beside the first ("Gemini Transcribe Live 1").
 */
export function launchedModels(titles: string[], lead: string): string[] {
  const text = plainHyphens(lead);
  const opening = modelMentions(text.slice(0, 1500)).map((m) => m.name);
  let first: string | undefined;
  for (const t of titles) if ((first = launchedModel(plainHyphens(t), text))) break;
  if (!first && WE_LAUNCH.test(text.slice(0, 1500))) first = opening[0];
  if (!first) return [];
  const family = first.split(/[\s-]/)[0];
  return [first, ...opening.filter((n) => n !== first && n.split(/[\s-]/)[0] === family)].filter((n) => !dateName(n)).slice(0, 4);
}

// OpenAI sometimes introduces a program in one post and names its model only
// in companion stories. Require a second, distinct story about OpenAI using the
// same model that day. Cite the story naming it, never infer a program link.
function openAIHeadlines(posts: LabPost[], fresh: LabPost[], x: ModelReader) {
  const days = new Set(fresh.map(p => p.date));
  const articles = posts.filter(p => p.date && days.has(p.date) && /^https:\/\/openai\.com\/index\/[\w-]+\/?$/.test(p.url))
    .map(p => ({ url: p.url, path: p.url.replace(/\/$/, ''), date: p.date, published: p.published, fresh: fresh.includes(p),
      title: plainHyphens(p.title ?? ''), summary: plainHyphens(p.summary ?? '') }))
    .filter(p => !NOT_YET.test(p.title + ' ' + p.summary));
  const found = new Set<string>();
  for (const p of articles) {
    const name = p.title.match(/^(GPT-[A-Z][a-z]{1,23}) [a-z]/)?.[1];
    if (!name || found.has(name) || !new RegExp('\\b' + name + '(?![\\w-])').test(p.summary)) continue;
    const corroborated = articles.some(q =>
      q.date === p.date && q.path !== p.path && (p.fresh || q.fresh) &&
      (q.summary.startsWith('OpenAI used ' + name + ' to ') || q.summary.startsWith('OpenAI uses ' + name + ' to ')));
    if (!corroborated) continue;
    found.add(name);
    x.add({ name, url: p.url, org: 'OpenAI', created: p.date }, { source: 'OpenAI site', kind: 'lab-post', url: p.url, published: p.published });
  }
}

const DATE_NAME = /\b(?:January|February|March|April|June|July|August|September|October|November|December)\s+\d{1,2}\b|\b20\d\d\.\d{1,2}\.\d{1,2}\b/;
/**
 * True when a name is a date that a page prints beside its title: a byline ("Reflection October 16, 2026") or a
 * dated release ("CLI 2026.09.11 Fusion"). The number reads as a version, so the name passes the other checks.
 */
export const dateName = (name: string) => DATE_NAME.test(name);

/**
 * The version of the launch-post rules: launchedModel, launchedModels and the site list. Raise it when a change lets
 * the reader name launches it used to skip. Each site's posts dated in the last two weeks are then read once more.
 * Gemini Titanium (2026-12-16) stayed out of the queue because its post was read a day before the rule that names it.
 */
export const SITE_RULES = '2';

// A research post can release a model well past the opening paragraphs. Require the
// lab's own model card and a release link naming the same repo on its own account.
function thinkingMachinesReleases(html: string): string[] {
  const body = html.replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, '');
  const cards = new Set([...body.matchAll(/<a\b[^>]*\shref="\/model-card\/([\w.-]+)\/?"/gi)].map(m => m[1].toLowerCase()));
  const found = new Set<string>();
  for (const m of body.matchAll(/\bwe(?: are|['’]re) releasing\s+<a\b[^>]*\shref="https:\/\/huggingface\.co\/thinkingmachines\/([\w.-]+)"[^>]*>([^<]+)<\/a>/gi)) {
    const name = m[1];
    if (cards.has(name.toLowerCase()) && m[2].trim() === name && !isRepack(name) && !ARTIFACT.test(name)) found.add(name);
  }
  return [...found];
}
/** Page fetches one run may make across all sites. The rest wait for the next run, so the reader ends in time. */
const SITE_PAGES = 24;
const daysBefore = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);

/**
 * New launch posts on labs' own sites. A post counts once its URL is new since the last run. A post that a run could
 * not read stays due: one past the cap of six for each site, one past the run's page budget, and one whose page
 * failed while its date is inside the window. On 2026-12-18 a second read of two weeks came to 42 pages on all sites.
 */
export async function labSites(x: ModelReader) {
  let pages = SITE_PAGES;
  const rereadFrom = daysBefore(x.from, 11);
  for (const site of LAB_SITES) {
    const text = await x.r.text(site.list).catch((e: Error) => (x.r.note(`${site.lab}: ${e.message}`), ''));
    if (!text) continue;
    const k = `site:${site.list}`;
    let posts = postsOf(site, text);
    if (site.list === TM_BLOG) {
      // Connectionism repeats a post in the footer without a date. Keep the dated copy.
      // The retired feed supplies a coverage check only. Start the index in the normal date window.
      const dated = posts.filter((p) => p.date);
      const urls = new Set(dated.map((p) => p.url));
      const previous = x.seen[k] ?? x.seen['site:https://thinkingmachines.ai/index.xml'] ?? [];
      if (!urls.size || urls.size !== dated.length || posts.some((p) => !urls.has(p.url)) || previous.some((url) => !urls.has(url))) {
        x.r.note('Thinking Machines: incomplete Connectionism index');
        continue;
      }
      posts = dated;
    }
    x.r.read(posts.length);
    const prev = x.seen[k] ? new Set(x.seen[k]) : null;
    const rules = `rules:${site.list}`;
    // Revisit only the affected site's recent posts when a site-specific rule changes.
    const version = site.lab === 'OpenAI' ? SITE_RULES + '-openai-1' : site.list === TM_BLOG ? SITE_RULES + '-cards-1' : SITE_RULES;
    const again = !!prev && x.seen[rules]?.[0] !== version;
    // the first run takes posts dated inside the window; an undated list starts as a baseline. After a change of
    // rules, the posts of the last two weeks are due once more, behind the new ones.
    const isNew = (p: LabPost) => (prev ? !prev.has(p.url) : !!p.date && p.date >= x.from);
    const due = [...posts.filter(isNew), ...(again ? posts.filter((p) => !isNew(p) && !!p.date && p.date >= rereadFrom) : [])];
    const fresh = due.slice(0, 6);
    const unread = new Set(due.slice(6).map((p) => p.url));
    for (const p of fresh) {
      let found: string[];
      if (site.pages === false) {
        // the page refuses scripts, so the feed's own words stand in for it
        found = launchedModels(pageTitles('', p.title), `${p.title ?? ''}. ${p.summary ?? ''}`);
      } else {
        if (pages <= 0) {
          unread.add(p.url);
          continue;
        }
        pages--;
        await new Promise((r) => setTimeout(r, x.pause ?? 1000));
        const html = await x.r.text(p.url).catch(() => '');
        if (!html) {
          if (p.date && p.date >= (again ? rereadFrom : x.from)) unread.add(p.url);
          continue;
        }
        const page = site.list === TM_BLOG ? html.replace(/<!--[\s\S]*?-->/g, '') : html;
        const main = page.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? page.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ?? page;
        found = launchedModels(pageTitles(html, p.title), stripTags(main).slice(0, 4000));
        if (site.list === TM_BLOG) found = [...new Set([...found, ...thinkingMachinesReleases(main)])];
      }
      // A sitemap's lastmod and an Atom update can refer to an edit of an old post.
      const published = site.kind === 'index' ? p.date : p.published;
      for (const name of found) x.add({ name, url: p.url, org: site.lab, created: p.date }, { source: `${site.lab} site`, kind: 'lab-post', url: p.url, published });
    }
    if (site.lab === 'OpenAI') openAIHeadlines(posts, fresh, x);
    x.seen[k] = posts.filter((p) => !unread.has(p.url)).map((p) => p.url);
    x.seen[rules] = [version];
  }
}

// ---- leaderboards ------------------------------------------------------------------------------------
/**
 * Board names with no model record (leaderboards.json `others`). A new name can reach two distinct boards
 * across runs in the discovery window. One board still adds evidence to a find from another source.
 */
export function boardNames(x: ModelReader, others: [string, string, ...unknown[]][], today = TODAY) {
  const groups = new Map<string, { name: string; boards: Set<string> }>();
  for (const [board, raw] of others) {
    const name = raw.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const k = modelKey(name);
    if (!k || /^(undisclosed|unknown|anonymous|human|baseline|random)/.test(k)) continue;
    const g = groups.get(k) ?? { name, boards: new Set<string>() };
    g.boards.add(board);
    groups.set(k, g);
  }
  x.r.read(groups.size);
  const before = x.seen.boards ? new Set(x.seen.boards) : null;
  // Speko listed Muse Realtime Voice one day before Arcada. Keep the first day, without renewing it on
  // each run. The baseline includes old names on just one board, which are never new on their own.
  const pending = new Map<string, string>();
  for (const entry of x.seen['boards:pending'] ?? []) {
    const [day, k] = entry.split(':');
    if (day >= x.from && before?.has(k) && groups.has(k)) pending.set(k, day);
  }
  for (const [k, g] of groups) {
    const fresh = before && !before.has(k);
    if (fresh && g.boards.size === 1) pending.set(k, today);
    if (!x.finds.has(k) && (g.boards.size < 2 || (!fresh && !pending.has(k)))) continue;
    pending.delete(k);
    const list = [...g.boards].sort();
    x.add({ name: g.name, url: `/benchmarks/${list[0]}/` }, { source: `Leaderboards (${list.length}: ${list.slice(0, 3).join(', ')}${list.length > 3 ? ', ...' : ''})`, kind: 'boards', url: `/benchmarks/${list[0]}/` });
  }
  x.seen.boards = [...groups.keys()];
  if (pending.size) x.seen['boards:pending'] = [...pending].map(([k, day]) => `${day}:${k}`);
  else delete x.seen['boards:pending'];
  if (!before) x.r.note('first run: recorded a baseline of board names');
}

// ---- score -------------------------------------------------------------------------------------------
// a lab's own launch post is the strongest single sign: with the lab known it reaches the top list on its own
const WEIGHT: Record<Kind, number> = { 'hf-lab': 3, 'hf-trending': 2, ainews: 3, bluesky: 3, boards: 3, 'lab-post': 5 };

/**
 * Evidence that a find is a new model worth cataloging. A release from a lab's own account, a news item, a maker's
 * post and two boards score 3 each, and a trending repo 2. A known lab, a second kind of source and 500 likes add 2
 * each, and a size of 7B or more adds 1.
 */
export function modelScore(f: ModelFind): number {
  const kinds = new Set(f.sources.map((s) => s.kind));
  let s = [...kinds].reduce((n, k) => n + WEIGHT[k], 0);
  if (f.lab) s += 2;
  if (kinds.size >= 2) s += 2;
  if ((f.likes ?? 0) >= 500) s += 2;
  if ((f.params ?? 0) >= 7) s += 1;
  return s;
}
