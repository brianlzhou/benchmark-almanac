// Newsletters, read only through the RSS feeds their publishers offer. Post pages are never crawled:
// Substack's and beehiiv's terms ban scraping, and the feed carries each issue in full.
import { key } from '../util.ts';
import { BARE, FROM, names, phraseNames, knownId, launchNames, arxivId, githubRepo, type Reader } from './core.ts';
import { parseFeed, benchmarkMentions, storyBenchmarks, stripTags, decode } from './text.ts';
import { noteAudit } from './audits.ts';

/**
 * The benchmark a bold AINews lead names: the whole lead when it holds a benchmark-style name ("SWE-bench
 * Multimodal", "Kimi Hallu Bench"), else that name, else a cataloged name ("OfficeQA Pro v2"). A topic such as
 * "Eval-to-deployment gap" names none.
 */
function benchName(s: string): string | undefined {
  if ((names(s).length || phraseNames(s).length) && !BARE.test(s) && s.length <= 40) return s;
  return names(s)[0] ?? (knownId(s) ? s : undefined);
}

/** Match a name to its citation in this bullet. Some leads group unrelated launches. */
export function ainewsLink(body: string, name: string, issue: string): string {
  const links = [...body.matchAll(/<a\b[^>]*?\bhref=["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  const url = (href: string) => decode(href).replace(/[?&]utm_.*$/, '');
  if (!links.length) return issue;
  if (links.length === 1) return url(links[0][1]);
  const target = key(name);
  // An anchor naming the benchmark is stronger evidence than a nearby mention.
  const direct = links.find(([, , label]) => key(stripTags(label)) === target);
  if (direct) return url(direct[1]);
  const lead = body.match(/^\s*(?:<p>)?\s*<(strong|b)>[^<]+<\/\1>/i);
  let start = lead?.[0].length ?? 0;
  const pattern = new RegExp('(?:^|[^a-z0-9])' + name.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&') + '(?![a-z0-9])', 'i');
  for (const anchor of links) {
    const context = stripTags(body.slice(start, anchor.index)).split(/(?<=[.!?])\s+/).at(-1)!;
    start = anchor.index + anchor[0].length;
    if (!pattern.test(context)) continue;
    const other = [...names(context), ...phraseNames(context)].some(n => !target.includes(key(n)));
    if (!other) return url(anchor[1]);
  }
  return issue;
}

export async function ainews(r: Pick<Reader, 'text' | 'read' | 'add'>) {
  // AINews (Latent Space) names new evals in its recap, with a link to the announcement.
  const xml = await r.text('https://latent.space/feeds/news.xml');
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1];
    const date = new Date((it.match(/<pubDate>([^<]+)<\/pubDate>/) ?? [])[1] ?? '').toISOString().slice(0, 10);
    if (date < FROM) continue;
    r.read();
    const link = (it.match(/<link>([^<]+)<\/link>/) ?? [])[1] ?? 'https://latent.space/news';
    const html = (it.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/) ?? it.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/) ?? [])[1] ?? '';
    // each bullet runs from its <li> to the next <li> or </li>, so nested lists do not swallow bullets
    for (const li of html.matchAll(/<li[^>]*>([\s\S]*?)(?=<li[\s>]|<\/li>)/g)) {
      const body = li[1];
      // a launch bullet opens with the bold name: "<b>BallotBench</b>: Nine agents..." or "<b>HackBench (Meta).</b> ..."
      const lead = body.match(/^\s*(?:<p>)?\s*<(strong|b)>([^<]{3,60})<\/\1>/);
      // any bullet can report an audit of a cataloged benchmark ("Benchmark audits: Prime Intellect found ...")
      {
        const text = stripTags(body);
        const first = text.replace(/^[^:]{0,60}:\s*/, '').split(/(?<=[.!?])\s/)[0].slice(0, 160);
        const src = (body.match(/href="(https?:\/\/[^"]+)"/) ?? [])[1]?.replace(/[?&]utm_[^"]*$/, '').replace(/&amp;/g, '&');
        noteAudit({ key: src && !/x\.com|twitter\.com/.test(src) ? src : `${link}#${key(first)}`, title: lead ? `${lead[2].replace(/[.:\s]+$/, '')}: ${first}` : first, text, url: src && !/x\.com|twitter\.com/.test(src) ? src : link, source: 'AINews', date });
      }
      if (!lead) continue;
      const bold = decode(lead[2]).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/[.:\s]+$/, '').trim();
      const plain = body.replace(/<[^>]+>/g, ' ');
      const before = html.slice(Math.max(0, (li.index ?? 0) - 2000), li.index ?? 0);
      const launch = /\b(introduc|launch|releas|new\b|announc|open-sourc|unveil|debut)/i.test(plain);
      const evalsHeading = /<(?:strong|b)>[^<]*\b(evals?|benchmarks?)\b[^<]*<\/(?:strong|b)>[^<]{0,4}(?:<\/p>)?\s*<ul/i.test(before);
      if (!launch && !evalsHeading) continue;
      const add = (nm: string, stageA: number) => {
        const url = ainewsLink(body, nm, link);
        r.add({ key: key(nm), name: nm, title: nm, url, stageA, general: true }, { curated: { source: 'AINews', url: link } });
      };
      // one bullet can name two benchmarks: "AutomationBench and OfficeQA Pro v2"
      const parts = bold.split(/\s+(?:and|&)\s+/);
      // A topic like “Video and OCR” can contain a catalog alias. In a mixed lead
      // prefer benchmark-style names. Otherwise search the prose as before.
      const explicit = parts.filter(p => names(p).length || phraseNames(p).length);
      const subjects = parts.every(benchName) ? parts : explicit.length ? explicit : [bold];
      let named = false;
      for (const part of subjects) {
        const nm = benchName(part);
        if (nm) {
          named = true;
          add(nm, 5);
        }
      }
      // a bullet led by a topic ("Reasoning effort: On the HF Harness Leaderboard, high effort ...") can still name a
      // benchmark in its text. Those count a little lower, since the bullet isn't about the benchmark itself.
      if (!named) {
        const text = stripTags(body);
        // the name finders want a capital first, so "3D Design Arena" comes back as "D Design Arena": put the digits back
        const whole = (nm: string) => {
          const i = text.indexOf(nm);
          const pre = i > 0 ? text.slice(Math.max(0, i - 4), i).match(/(?:^|[^\w])(\d+)$/) : null;
          return pre ? `${pre[1]}${nm}` : nm;
        };
        for (const nm of new Set([...names(text), ...phraseNames(text)].map(whole))) add(nm, 4);
      }
    }
  }
}

/**
 * The benchmark a launch post names only by its site: Dwarkesh Patel's "The benchmark where AIs have to lie to win"
 * calls it a benchmark in the title and links clocktowerbench.com, which gives the name Clocktower Bench.
 */
export function launchSite(html: string, title: string): { name: string; url: string } | undefined {
  if (!/\b(?:benchmark|eval|evals|leaderboard)\b/i.test(title)) return;
  for (const m of html.matchAll(/href="(https?:\/\/[^"]+)"/g)) {
    let host = '';
    try {
      host = new URL(m[1].replace(/&amp;/g, '&')).hostname;
    } catch {
      continue;
    }
    const [label, tld] = host.split('.').slice(-2);
    const parts = label?.match(/^([a-z0-9-]{3,}?)-?(bench|evals?|arena)$/);
    if (!parts || !tld) continue;
    const words = parts[1].split('-').map((w) => w[0].toUpperCase() + w.slice(1));
    return { name: `${words.join(' ')} ${parts[2][0].toUpperCase()}${parts[2].slice(1)}`, url: `https://${label}.${tld}/` };
  }
}

/**
 * Reads a newsletter's feed and adds each benchmark its recent posts name, credited to the newsletter. A publisher
 * that launches its own benchmarks (`launches`, the org it names) also gets the benchmark a post introduces, and
 * `mentions: false` skips the other names, for a publisher that writes mostly about other things.
 */
async function newsletter(r: Reader, o: { source: string; feed: string; own: RegExp; evalSection?: RegExp; posts?: RegExp; textToo?: boolean; titles?: boolean; launches?: string; mentions?: boolean; stories?: boolean }) {
  const items = parseFeed(await r.text(o.feed)).filter((it) => it.date >= FROM && (!o.posts || o.posts.test(o.textToo ? `${it.title} ${stripTags(it.html)}` : it.title)));
  r.read(items.length);
  for (const it of items) {
    if (o.launches) {
      // the opening of a launch post says what it launches: "GDPx is a benchmark that covers..."
      const found = launchNames(stripTags(it.html).slice(0, 4000), it.title);
      for (const nm of found)
        r.add({ key: key(nm), name: nm, title: it.title, url: it.link, org: o.launches, introduced: true, stageA: 6, general: true }, { curated: { source: o.source, url: it.link } });
      // or names it only by the site it links
      const site = found.length ? undefined : launchSite(it.html, it.title);
      if (site) r.add({ key: key(site.name), name: site.name, title: it.title, url: site.url, org: o.launches, introduced: true, stageA: 6, general: true }, { curated: { source: o.source, url: it.link } });
    }
    // a link blog titles a post with the benchmark it writes about ("CompileBench: Can AI Compile 22-year-old Code?")
    if (o.titles)
      for (const nm of names(it.title)) r.add({ key: key(nm), name: nm, title: it.title, url: it.link, stageA: 5, general: true }, { curated: { source: o.source, url: it.link } });
    if (o.mentions === false) continue;
    // a newsletter that heads each story with a bold headline also names benchmarks whose names look like any other
    // word (Higgs-Multilingual, MatScope): storyBenchmarks reads them from the headline, the "Read more" link and the
    // sentence that says someone built one
    const told = o.stories ? storyBenchmarks(it.html) : [];
    for (const m of [...told, ...benchmarkMentions(it.html, { own: o.own, evalSection: o.evalSection })]) {
      const url = m.url ?? it.link;
      const arxiv = arxivId(url);
      r.add(
        { key: arxiv ?? key(m.name), name: m.name, title: m.name, url, arxiv, repo: githubRepo(url), stageA: 5, general: true },
        { curated: { source: o.source, url: it.link } },
      );
    }
  }
}

// Zvi's weekly "AI #N" roundup has an On Your Marks section on benchmarks. WordPress.com's terms have no
// crawling clause for readers, and its robots.txt allows the feed.
export const zvi = (r: Reader) =>
  newsletter(r, { source: "Don't Worry About the Vase", feed: 'https://thezvi.wordpress.com/tag/ai/feed/', own: /thezvi\.(?:wordpress|substack)\.com/, evalSection: /on your marks|benchmark|evals?\b/i });

// Import AI leads many issues with a named benchmark, each story ending in a "Read more" link to the paper.
export const importAi = (r: Reader) => newsletter(r, { source: 'Import AI', feed: 'https://jack-clark.net/feed/', own: /jack-clark\.net|importai\.substack\.com/, stories: true });

// Epoch AI's own feed lists its posts, reports and newsletter issues, with a summary of each. Its home page links the
// feed. The newsletter's Substack feed refuses GitHub's computers (403 in 80 of 97 runs to 2027-01-01).
export const epochSubstack = (r: Reader) =>
  newsletter(r, {
    source: 'The Epoch Brief',
    feed: 'https://epoch.ai/atom.xml',
    own: /(?:epochai\.substack\.com|\/\/(?:www\.)?epoch\.ai)/,
    evalSection: /reviewing benchmarks|how good is ai getting|new benchmark/i,
    launches: 'Epoch AI',
  });

// SemiAnalysis launches its own benchmarks (GDPx, InferenceMAX) in its newsletter. Most posts are about chips and
// datacenters, so only launches count. Read through the Substack feed, which carries each post in full.
export const semianalysis = (r: Reader) =>
  newsletter(r, { source: 'SemiAnalysis', feed: 'https://newsletter.semianalysis.com/feed', own: /semianalysis\.com/, launches: 'SemiAnalysis', mentions: false });

// Dwarkesh Patel launched Clocktower Bench in a post and video essay on 2026-11-05. Most posts are podcast
// episodes that mention many benchmarks in passing, so only launches count. Read through the Substack feed.
export const dwarkesh = (r: Reader) =>
  newsletter(r, { source: 'Dwarkesh Podcast', feed: 'https://www.dwarkesh.com/feed', own: /dwarkesh\.com/, launches: 'Dwarkesh Patel', mentions: false });

export const interconnects = (r: Reader) => newsletter(r, { source: 'Interconnects', feed: 'https://www.interconnects.ai/feed', own: /interconnects\.ai/ });

// Sebastian Raschka's Ahead of AI: deep technical newsletter covering LLM evaluations and open benchmarks.
export const aheadOfAi = (r: Reader) =>
  newsletter(r, { source: 'Ahead of AI', feed: 'https://magazine.sebastianraschka.com/feed', own: /sebastianraschka\.com/, evalSection: /benchmark|evals?|leaderboard/i });

// Last Week in AI: weekly roundup summarizing new AI benchmarks and evaluation papers.
export const lastWeekInAi = (r: Reader) =>
  newsletter(r, { source: 'Last Week in AI', feed: 'https://lastweekin.ai/feed', own: /lastweekin\.ai/, evalSection: /benchmark|evals?|leaderboard/i });

// AlphaSignal: daily AI research newsletter (robots.txt allows search and AI indexing via RSS).
export const alphasignal = (r: Reader) =>
  newsletter(r, { source: 'AlphaSignal', feed: 'https://alphasignal.ai/feed', own: /alphasignal\.ai/, evalSection: /benchmark|evals?|leaderboard/i });

// Titles such as "CompileBench" hold no whole word like "benchmark", so a title can also end in Bench, and the text counts.
const EVAL_POST = /bench(?:es|mark\w*)?\b|\bevals?\b|\bleaderboard|\barena\b/i;
// Simon Willison's Weblog: tracks practical developer, agent, and coding benchmarks launched outside papers.
export const simonWillison = (r: Reader) =>
  newsletter(r, { source: "Simon Willison's Weblog", feed: 'https://simonwillison.net/atom/everything/', own: /simonwillison\.net/, posts: EVAL_POST, textToo: true, titles: true });

// METR Blog: announces METR's own autonomy, time-horizon, and capability evaluations via official RSS.
export const metrBlog = (r: Reader) =>
  newsletter(r, { source: 'METR', feed: 'https://metr.org/blog/rss.xml', own: /metr\.org/, launches: 'METR', evalSection: /benchmark|eval|horizon|task/i });

// MLCommons news feed: announces MLPerf and AILuminate benchmark releases.
export const mlcommons = (r: Reader) =>
  newsletter(r, { source: 'MLCommons', feed: 'https://mlcommons.org/feed/', own: /mlcommons\.org/, launches: 'MLCommons', posts: /\b(benchmark|mlperf|ailuminate|eval|leaderboard)\b/i });

// Redwood Research blog: publishes AI control, sabotage, and safety evaluations.
export const redwoodResearch = (r: Reader) =>
  newsletter(r, { source: 'Redwood Research', feed: 'https://blog.redwoodresearch.org/feed', own: /redwoodresearch\.org/, launches: 'Redwood Research', evalSection: /benchmark|eval|control|sabotage/i });

// Palisade Research blog: publishes offensive cyber, scheming, and dangerous-capability benchmarks.
export const palisadeResearch = (r: Reader) =>
  newsletter(r, { source: 'Palisade Research', feed: 'https://palisaderesearch.org/feed.xml', own: /palisaderesearch\.org/, launches: 'Palisade Research', evalSection: /benchmark|eval|cyber|safety/i });

// LessWrong and Alignment Forum posts tagged "AI Evaluations" or "AI Benchmarking" via the public GraphQL API.
export interface LessWrongPost {
  _id?: string;
  title?: string;
  pageUrl?: string;
  postedAt?: string;
  baseScore?: number;
  contents?: { html?: string | null } | null;
}
export function parseLesswrongPosts(posts: LessWrongPost[], from = FROM, minKarma = 20): { id: string; title: string; url: string; date: string; karma: number; html: string }[] {
  const out: { id: string; title: string; url: string; date: string; karma: number; html: string }[] = [];
  const seenIds = new Set<string>();
  for (const p of posts) {
    const id = p._id ?? '';
    const title = (p.title ?? '').trim();
    const url = p.pageUrl ?? '';
    const date = (p.postedAt ?? '').slice(0, 10);
    const karma = p.baseScore ?? 0;
    if (!id || !title || !url || seenIds.has(id) || date < from || karma < minKarma) continue;
    seenIds.add(id);
    out.push({ id, title, url, date, karma, html: p.contents?.html ?? '' });
  }
  return out;
}
export async function lesswrongEvals(r: Reader) {
  // Tag IDs for "AI Evaluations" (FBRwHSmTudwiHHtrn) and "AI Benchmarking" (ZwpcAKEFoYa3uBEjA)
  const tagIds = ['FBRwHSmTudwiHHtrn', 'ZwpcAKEFoYa3uBEjA'];
  const all: LessWrongPost[] = [];
  for (const tagId of tagIds) {
    const query = `{ posts(input: { terms: { view: "tagRelevance", tagId: "${tagId}", limit: 30, sortedBy: "new" } }) { results { _id title pageUrl postedAt baseScore contents { html } } } }`;
    const res = await r
      .json<{ data?: { posts?: { results?: LessWrongPost[] } } }>('https://www.lesswrong.com/graphql', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query }),
        timeout: 30_000,
      })
      .catch((e: Error) => (r.note(`one tag failed: ${e.message}`), { data: undefined }));
    all.push(...(res.data?.posts?.results ?? []));
  }
  const posts = parseLesswrongPosts(all, FROM);
  r.read(posts.length);
  for (const p of posts) {
    const text = stripTags(p.html).slice(0, 8000);
    noteAudit({ key: p.url, title: p.title, text, url: p.url, source: 'LessWrong', date: p.date });
    for (const nm of launchNames(text.slice(0, 4000), p.title)) {
      r.add({ key: key(nm), name: nm, title: p.title, url: p.url, upvotes: p.karma, introduced: true, stageA: 6, general: true }, { curated: { source: 'LessWrong', url: p.url } });
    }
    for (const m of benchmarkMentions(p.html, { own: /lesswrong\.com|alignmentforum\.org/ })) {
      const url = m.url ?? p.url;
      const arxiv = arxivId(url);
      r.add({ key: arxiv ?? key(m.name), name: m.name, title: m.name, url, arxiv, repo: githubRepo(url), stageA: 5, general: true }, { feed: 'LessWrong' });
    }
  }
}

// Prime Intellect publishes audits of public evaluations on its blog (AutomationBench, OfficeQA Pro v2 and
// HLE-Diamond on 2026-11-03). The blog has no feed, so its sitemap, which robots.txt allows and which dates each
// post, gives the new posts. Its terms have no clause about automated reading. Posts go only to the audit queue.
export async function primeBlog(r: Reader) {
  const xml = await r.text('https://www.primeintellect.ai/sitemap.xml');
  const posts = [...xml.matchAll(/<url>\s*<loc>(https:\/\/www\.primeintellect\.ai\/blog\/[^<]+)<\/loc>\s*<lastmod>(\d{4}-\d\d-\d\d)/g)].map((m) => ({ url: m[1], date: m[2] })).filter((p) => p.date >= FROM);
  for (const p of posts.slice(0, 10)) {
    const html = await r.text(p.url).catch(() => '');
    if (!html) continue;
    r.read();
    const title = stripTags((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) ?? html.match(/<title>([\s\S]*?)<\/title>/i) ?? [])[1] ?? p.url);
    const main = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? html.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ?? html;
    noteAudit({ title, text: stripTags(main).slice(0, 12000), url: p.url, source: 'Prime Intellect', date: p.date });
  }
}
