// Reading RSS and Atom feeds, and finding benchmark names in newsletter and blog HTML.
import { names, phraseNames, isoDate, BARE } from './core.ts';
import { key } from '../util.ts';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
export function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export const stripTags = (html: string) =>
  decode(
    html
      .replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();

export interface FeedItem {
  title: string;
  link: string;
  date: string;
  /** A publication date can start a release review. An edit date cannot. */
  published?: string;
  /** The item's HTML body: full content when the feed has it, else the summary. */
  html: string;
}

function field(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'));
  if (!m) return '';
  const raw = m[1].trim();
  const cdata = raw.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  return cdata ? cdata[1] : decode(raw);
}

/** Items of an RSS 2.0 or Atom feed. */
export function parseFeed(xml: string): FeedItem[] {
  const out: FeedItem[] = [];
  for (const m of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const b = m[2];
    const link = field(b, 'link') || (b.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/) ?? b.match(/<link[^>]*href="([^"]+)"/) ?? [])[1] || '';
    const published = field(b, 'pubDate') || field(b, 'published');
    out.push({
      title: stripTags(field(b, 'title')),
      link: decode(link.trim()),
      date: isoDate(published || field(b, 'updated') || field(b, 'dc:date')),
      published: isoDate(published) || undefined,
      html: field(b, 'content:encoded') || field(b, 'content') || field(b, 'description') || field(b, 'summary'),
    });
  }
  return out;
}

export interface Mention {
  name: string;
  /** The link given for it, if any. */
  url?: string;
}

// a sentence that names a benchmark as one: a launch, or the words benchmark, eval, leaderboard or test
const CUE =
  /\b(new|introduc\w*|launch\w*|releas\w*|unveil\w*|debut\w*|announc\w*|open-sourc\w*|present\w*|propos\w*|built|builds|creat\w*|benchmarks?|evals?|evaluations?|leaderboards?|test(?:s|ed)? (?:of|for|how|whether)|measures?)\b/i;
const BLOCK = /<(h[1-6]|p|li|blockquote|td|th|figcaption)\b[^>]*>([\s\S]*?)<\/\1>/gi;
const HREF = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;

/**
 * Benchmark names in an article. A name counts when the sentence around it reads as a benchmark (a launch
 * word, or "benchmark", "eval", "leaderboard"), or when it sits under a heading about evals such as Zvi's
 * "On Your Marks". Each name takes the link whose text names it, else the first outside link near it.
 */
export function benchmarkMentions(html: string, opts: { evalSection?: RegExp; own: RegExp; all?: boolean }): Mention[] {
  const body = html.replace(/<(script|style|figure|picture|svg)\b[\s\S]*?<\/\1>/gi, ' ');
  const blocks: { heading: boolean; html: string; text: string }[] = [];
  for (const m of body.matchAll(BLOCK)) blocks.push({ heading: m[1][0].toLowerCase() === 'h', html: m[2], text: stripTags(m[2]) });
  const outside = (u: string) => /^https?:\/\//.test(u) && !opts.own.test(u) && !/substack\.com\/(?:subscribe|redirect|app-link)|substackcdn|wp\.com|gravatar|mailto:/i.test(u);
  const links = (h: string) => [...h.matchAll(HREF)].map((a) => ({ url: decode(a[1]), text: stripTags(a[2]) })).filter((a) => outside(a.url));

  const found = new Map<string, Mention>();
  let section = '';
  blocks.forEach((b, i) => {
    if (b.heading) {
      section = b.text;
      return;
    }
    const inEvals = !!opts.evalSection && opts.evalSection.test(section);
    const candidates = [...names(b.text), ...phraseNames(b.text)];
    if (!candidates.length) return;
    const sentences = b.text.split(/(?<=[.!?])\s+/);
    for (const name of candidates) {
      if (found.has(name)) continue;
      const sentence = sentences.find((s) => s.includes(name)) ?? b.text;
      if (!opts.all && !inEvals && !CUE.test(sentence.replace(name, ' '))) continue;
      const own = links(b.html);
      const near = blocks.slice(i + 1, i + 4).flatMap((x) => (x.heading ? [] : links(x.html)));
      const named = own.find((a) => a.text.includes(name)) ?? own.find((a) => sentence.includes(a.text) && a.text.length > 3);
      found.set(name, { name, url: (named ?? own[0] ?? near.find((a) => /read more|paper|arxiv|github|blog/i.test(a.text) || /arxiv\.org|github\.com/.test(a.url)))?.url });
    }
  });
  // a name inside a longer one ("Bench" phrase inside "Foo Bench Pro") is the same find
  const all = [...found.values()];
  return all.filter((m) => !all.some((o) => o !== m && o.name.length > m.name.length && o.name.includes(m.name)));
}

// A story whose bold headline says it is about a benchmark: Import AI's "New benchmark tests voice cloning in 110
// languages:". Such a benchmark's name often has no benchmark word in it (Higgs-Multilingual, MatScope, AscendGYM),
// so `names` misses it. The story gives it: the headline ("KILT: 11 data sets, one big benchmark", "Enter BSuite"),
// the "Read more" link titled "Name: an open TTS benchmark ...", or a sentence saying someone built "Name, a series
// of tests".
const STORY_CUE = /\b(benchmark\w*|evals?|evaluations?|leaderboards?|test suites?|testbeds?)\b/i;
const KIND = /\b(benchmark\w*|evals?|evaluat\w*|leaderboards?|tests?|test suites?|testbeds?|datasets?|suites?|arenas?|challenges?)\b/i;
// a version number may carry dots ("Terminal-Bench 2.0"), but a sentence's full stop ends the name
const NAMED = `([A-Z][\\w'’+-]*(?:\\.\\d+)*(?:[ -][A-Z0-9][\\w'’+-]*(?:\\.\\d+)*){0,3})`;
// "have built MatScope, a series of tests", "built and released ManiSkill2, a large-scale robotic manipulation benchmark"
const built = (kinds: string) => new RegExp(`\\b(?:built|released|introduced|developed|created|published|launched|designed|unveiled|made)(?: and \\w+)? ${NAMED},? (?:(?:a|an|the|which is a|which is an)\\s+)?(?:[\\w-]+\\s+){0,5}?(?:${kinds})\\b`);
const BUILT = built('benchmark\\w*|evals?|evaluations?|tests?|test suite|testbed|dataset|leaderboard|suite|challenge');
// outside a benchmark story, "built X, a new dataset" is usually training data, so only test words count
const BUILT_TEST = built('benchmark\\w*|evals?|evaluations?|tests?|test suite|testbed|leaderboard|challenge');
// "a benchmark for knowledge-intensive language tasks, called KILT", "The benchmark is called BLiMP"
const CALLED = new RegExp(`\\b(?:benchmark|test|eval|evaluation|dataset|suite|testbed)s?\\b[^.]{0,80}?\\b(?:is |was )?(?:called|named|dubbed) ${NAMED}`);
const HEAD_NAMES = [
  new RegExp(`^${NAMED}(?::| [–—-] )`), // "KILT: 11 data sets ...", "Dynabench – the dynamic benchmark"
  new RegExp(`^${NAMED} (?:gives|offers|tests|measures|checks|is|does)\\b`), // "Eyeballvul gives us a ... benchmark"
  new RegExp(`\\bEnter (?:the )?${NAMED}`), // "... we need new evaluation methods. Enter BSuite"
  new RegExp(`[‘“'"]${NAMED}[’”'"]`), // "Testing the frontiers of language modeling with ‘BLiMP’"
];
const NOT_NAME = /^(A|An|The|This|That|These|It|Its|They|We|Our|New|Why|How|What|Researchers?|Scientists?|People|AI|LLMs?|Models?)$/;
// a story's headline: bold text ending in a colon, a line break, then a tagline that opens with an ellipsis
const HEADLINE = /<(b|strong)\b[^>]*>((?:(?!<\/\1>)[\s\S]){4,300}?):\s*(?:<br\s*\/?>|<\/?span\b[^>]*>|\s)*<\/\1>(?:<br\s*\/?>|<\/?(?:em|i|span)\b[^>]*>|\s)*(?:…|&#8230;|&hellip;|\.\.)/gi;

export function storyBenchmarks(html: string): Mention[] {
  const out = new Map<string, Mention>();
  const starts = [...html.matchAll(HEADLINE)].map((m) => ({ at: m.index ?? 0, head: stripTags(m[2]).replace(/^[\s*#]+/, '').replace(/\s+/g, ' ').trim() }));
  starts.forEach(({ at, head }, i) => {
    const s = html.slice(at, starts[i + 1]?.at ?? html.length);
    // a story whose headline isn't about a benchmark can still open by saying someone built one
    if (!STORY_CUE.test(head)) {
      const m = stripTags(s).replace(/\s+/g, ' ').slice(0, 800).match(BUILT_TEST);
      const nm = m?.[1].replace(/[.,’']+$/, '').trim();
      if (nm && !NOT_NAME.test(nm) && nm.length >= 3 && !BARE.test(nm) && !out.has(key(nm))) out.set(key(nm), { name: nm, url: decode(s.match(/Read more(?:[^<]|<\/?(?:b|strong|span|i|em)\b[^>]*>){0,80}?<a\b[^>]*href="([^"]+)"/i)?.[1] ?? '') || undefined });
      return;
    }
    const more = s.match(/Read more(?:[^<]|<\/?(?:b|strong|span|i|em)\b[^>]*>){0,80}?<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const url = more ? decode(more[1]) : undefined;
    const title = more ? stripTags(more[2]).replace(/\s+/g, ' ') : '';
    const text = stripTags(s).replace(/\s+/g, ' ');
    const found: string[] = [];
    for (const re of HEAD_NAMES) {
      const m = head.match(re);
      if (m) found.push(m[1]);
    }
    // "Higgs-Multilingual: an open TTS benchmark for zero-shot voice cloning in 110 languages (BosonAI blog)"
    const colon = title.match(/^([^:]{2,60}):\s+(.+)$/);
    if (colon && KIND.test(colon[2]) && colon[1].split(/\s+/).length <= 5 && /[A-Z0-9]/.test(colon[1])) found.push(colon[1].trim());
    for (const re of [BUILT, CALLED]) {
      const m = text.match(re);
      if (m) found.push(m[1]);
    }
    for (const raw of found) {
      const nm = raw.replace(/[.,’']+$/, '').trim();
      if (NOT_NAME.test(nm) || nm.length < 3 || BARE.test(nm)) continue;
      if (!out.has(key(nm))) out.set(key(nm), { name: nm, url });
    }
  });
  return [...out.values()];
}
