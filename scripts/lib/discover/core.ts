// Shared parts of the discovery job: the run window, the names already cataloged, Stage A and Stage B,
// the review store, and the reader handle that each source runs with.
import { setTimeout as sleep } from 'node:timers/promises';
import { githubRequest } from './github.ts';
import { spaceLookup } from '../../../src/lib/hf-spaces.ts';
import { reviewedDiscoveryLookup, reviewedNamesake } from '../../../src/lib/reviewed-discoveries.ts';
import { reviewedLinkLookup } from '../../../src/lib/discovery-links.ts';
import { pausedURL } from '../../../src/lib/source-pauses.ts';
import { existsSync } from 'node:fs';
import { paperLocation } from '../paper-location.ts';
import { dataPath, readJson, key, today, daysAgo } from '../util.ts';

export const DAYS = Number(process.argv[process.argv.indexOf('--days') + 1]) || 3;
export const TODAY = today();
export const FROM = daysAgo(DAYS);

export interface Source {
  source: string;
  url: string;
}
export interface Candidate {
  key: string;
  name: string;
  title: string;
  url: string;
  first: string;
  last: string;
  org?: string;
  repo?: string;
  /** A live leaderboard or benchmark site that the source links beside its own page (an arXiv comment's "Leaderboard:" link). */
  site?: string;
  dataset?: string;
  arxiv?: string;
  upvotes?: number;
  stars?: number;
  feeds: string[];
  curated: Source[];
  registries: Source[];
  stageA: number;
  general: boolean;
  niche: boolean;
  score: number;
  decision: 'catalog' | 'watch';
  /** A cataloged benchmark with the same name that is a different test (Ai2's StateBench, Microsoft's STATE-Bench). */
  sameNameAs?: string;
}
export interface Store {
  updated: string | null;
  items: Candidate[];
  seen?: Record<string, string[]>;
  /** Papers that introduce a benchmark the almanac already catalogs without a paper link. */
  papers?: PaperFind[];
}
export interface PaperFind {
  /** The cataloged record the paper introduces. */
  benchmark: string;
  arxiv: string;
  title: string;
  url: string;
  source: string;
  first: string;
  last: string;
}
/** `introduced` marks a find whose source introduces it: the paper's abstract or the launch post names it as its own. */
export type Find = Partial<Candidate> & { key: string; name: string; title: string; url: string; introduced?: boolean };
export interface How {
  feed?: string;
  curated?: Source;
  registry?: Source;
}

// ---- the registry, for telling new from known ----------------------------------------------------
const registry = readJson<{ id: string; name: string; org?: string; aliases?: string[]; links?: Record<string, string>; evidence?: string[] }[]>(dataPath('benchmarks.json'));
const registryById = new Map(registry.map((b) => [b.id, b]));
const known = new Map<string, string>();
// arXiv id -> registry id, so a find listed under its paper title still meets the benchmark it introduced
const knownPapers = new Map<string, string>();
/** The arXiv id in an arXiv or Hugging Face papers link. */
export const arxivId = (url?: string) => url?.match(/(?:arxiv\.org\/(?:abs|pdf|html)|huggingface\.co\/papers)\/(\d{4}\.\d{4,5})/)?.[1];
// every record with a name, for names two records share (Ai2's StateBench, Microsoft's STATE-Bench)
const knownAll = new Map<string, string[]>();
function catalogPaper(b: (typeof registry)[number]): string | undefined {
  if (!b.links?.paper) return;
  const { at } = paperLocation(b.id, b.links.paper);
  return 'source' in at && at.source === 'arxiv' ? at.key : undefined;
}
for (const b of registry) {
  for (const n of [b.name, ...(b.aliases ?? [])])
    if (key(n).length >= 3) {
      known.set(key(n), b.id);
      if (!knownAll.get(key(n))?.includes(b.id)) knownAll.set(key(n), [...(knownAll.get(key(n)) ?? []), b.id]);
    }
  const paper = catalogPaper(b);
  if (paper && !knownPapers.has(paper)) knownPapers.set(paper, b.id);
}
// a record's own name comes before another record's alias: "DeployBench" alone is xAI's, which has no qualifier
for (const b of registry) if (key(b.name).length >= 3) known.set(key(b.name), b.id);
// finds someone already checked and left out (data/reviewed.json, shown on the New page) do not come back to the queue.
// A left-out name often carries a gloss, "BedBench (Where Do Vision Language Models Fail at 3D Reasoning?)", or lists
// several names, "Ada-LEval, CIBench (OpenCompass)": each name and a paper title in the parentheses count on their own.
// Scope a reviewed LightEval adapter to its module. A generic file stem such as
// "arithmetic" can also be the name of an unrelated paper or a new task.
const reviewedLightEval = new Map<string, string>();
const reviewedPath = dataPath('reviewed.json');
const reviewed = existsSync(reviewedPath) ? readJson<{ added?: { url?: string }[]; rejected?: { name: string; url?: string }[] }>(reviewedPath) : {};
// left-out mark -> the finds it stands for. One name can be left out for two different papers.
const leftOut = new Map<string, { name: string; url?: string }[]>();
const knownSpace = spaceLookup(registry, reviewed.rejected ?? []);
const knownLink = reviewedLinkLookup(registry, reviewed.rejected ?? []);
const reviewedFind = reviewedDiscoveryLookup(registry, reviewed.rejected ?? []);
if (reviewed.rejected) {
  for (const r of reviewed.rejected) {
    const file = /^LightEval module ([\w-]+\.py)$/.exec(r.name)?.[1];
    if (file && r.url === 'https://github.com/huggingface/lighteval/blob/main/src/lighteval/tasks/tasks/' + file) {
      reviewedLightEval.set(r.url, key(file.slice(0, -3)));
      continue;
    }
    const m = r.name.match(/^(.*?)\s*\((.+)\)\s*$/);
    const outer = m ? m[1] : r.name;
    const names = [r.name, outer, ...(outer.includes(',') ? outer.split(/\s*,\s*/) : [])];
    // a short gloss is usually an organization ("OpenCompass"), which must not block that name; a long one is a title
    if (m && m[2].split(/\s+/).length >= 4) names.push(m[2]);
    for (const n of names) {
      if (key(n).length < 3) continue;
      if (!known.has(key(n))) known.set(key(n), `left-out:${key(r.name)}`);
      const mark = known.get(key(n))!;
      if (mark.startsWith('left-out:') && !leftOut.get(mark)?.includes(r)) leftOut.set(mark, [...(leftOut.get(mark) ?? []), r]);
    }
    const paper = arxivId(r.url);
    if (paper && !knownPapers.has(paper)) knownPapers.set(paper, `left-out:${key(r.name)}`);
  }
}
/**
 * A benchmark's own home: a GitHub repository or a website that carries its name, such as github.com/robotdeploybench/deploybench
 * and robotdeploybench.org for DeployBench. A find with a home says which test it is, even when the source only mentions it.
 * Copies on dataset hubs, posts, papers and shared sites are not homes.
 */
export function ownHome(name: string, url?: string | null): string | undefined {
  const stem = key(name.replace(/\s*\(.*?\)\s*/g, ' ').replace(/[\s-]*v?\d+(?:\.\d+)*\s*$/i, ''));
  if (!url || stem.length < 5 || !URL.canParse(url)) return;
  const u = new URL(url);
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'github.com') {
    const repo = u.pathname.match(/^\/([\w.-]+\/[\w.-]+)/)?.[1].toLowerCase().replace(/\.git$/, '');
    return repo && key(repo).includes(stem) ? 'github.com/' + repo : undefined;
  }
  if (/(?:^|\.)(?:huggingface\.co|kaggle\.com|arxiv\.org|x\.com|bsky\.app|hf\.space)$/.test(host)) return;
  return key(host.split('.').slice(0, -1).join('')).includes(stem) ? host : undefined;
}
// a benchmark's own home -> its record, so that a find among several namesakes meets the right one
const homeOwner = new Map<string, string>();
for (const b of registry) for (const url of [...Object.values(b.links ?? {}), ...(b.evidence ?? [])]) {
  const home = ownHome(b.name, url);
  if (home && !homeOwner.has(home)) homeOwner.set(home, b.id);
}
const ownerOf = (c: { name: string; url?: string; repo?: string; site?: string }) =>
  [c.repo, c.site, c.url].map((u) => homeOwner.get(ownHome(c.name, u) ?? '')).find(Boolean);
// every repository and website that a record or a reviewed find links
const linkedHomes = new Set<string>();
for (const url of [...registry.flatMap((b) => [...Object.values(b.links ?? {}), ...(b.evidence ?? [])]), ...(reviewed.added ?? []).map((a) => a.url), ...(reviewed.rejected ?? []).map((a) => a.url)]) {
  if (!url || !URL.canParse(url)) continue;
  const u = new URL(url);
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const repo = host === 'github.com' ? u.pathname.match(/^\/([\w.-]+\/[\w.-]+)/)?.[1].toLowerCase().replace(/\.git$/, '') : undefined;
  linkedHomes.add(repo ? 'github.com/' + repo : host);
}
/** The home of a find that no record and no reviewed find links. */
function newHome(c: { name: string; url?: string; repo?: string; site?: string }): string | undefined {
  const homes = [c.repo, c.site, c.url].map((u) => ownHome(c.name, u)).filter((h): h is string => !!h);
  return homes.some((h) => linkedHomes.has(h)) ? undefined : homes[0];
}
const repoKey = (u?: string) => u?.match(/github\.com\/([\w.-]+\/[\w.-]+)/i)?.[1].toLowerCase().replace(/\.git$/, '');
// one maker, several spellings in the catalog's org field
const ORG_SPELLINGS: [RegExp, string][] = [
  [/allen ?institute for ai|allenai/gi, 'ai2'],
  [/google deepmind|deepmind/gi, 'google'],
  [/meta ai|facebook ai research|facebook/gi, 'meta'],
];
const orgKey = (s?: string) => key(ORG_SPELLINGS.reduce((t, [re, v]) => t.replace(re, v), s ?? '')).replace(/^(the|team)/, '');
/**
 * Whether a find that introduces its own benchmark is a different test from the cataloged record with the same
 * name: its paper, repository or organization differs. Ai2's StateBench (2026) is not Microsoft's STATE-Bench.
 * A find that only mentions a name carries no paper or maker of its own. It counts only when it links a home that
 * no record links, and the record has another home. In December 2026 xAI's DeployBench (setting up research code)
 * hid DeployBench (robots on factory tasks) from every source that did not name its maker.
 */
function otherWithSameName(c: { name: string; introduced?: boolean; arxiv?: string; repo?: string; org?: string; url?: string; site?: string }, id: string): boolean {
  const b = registryById.get(id);
  if (!b) return false;
  if (newHome(c) && Object.values(b.links ?? {}).some((u) => ownHome(b.name, u))) return true;
  if (!c.introduced) return false;
  // a find that links the record's own site is the record
  const host = (u?: string | null) => {
    try {
      return u ? new URL(u).hostname.replace(/^www\./, '') : '';
    } catch {
      return '';
    }
  };
  const mineHost = host(c.url);
  if (mineHost && !/^(?:arxiv\.org|github\.com|huggingface\.co|x\.com|bsky\.app)$/.test(mineHost) && Object.values(b.links ?? {}).some((u) => host(u) === mineHost)) return false;
  // a different paper counts only when the record has one. A record with no paper may simply be meeting its own
  // paper for the first time (FrontierPhysics' leaderboard came two months before its arXiv paper)
  if (c.arxiv && b.links?.paper && c.arxiv !== catalogPaper(b)) return true;
  const mine = repoKey(c.repo);
  const theirs = repoKey(b.links?.repo);
  if (mine && theirs && mine !== theirs) return true;
  const [o1, o2] = [orgKey(c.org), orgKey(b.org)];
  // "Julius AI" and "Julius Research" are one maker: the names share their first word
  const first = (s?: string) => key((s ?? '').split(/[\s,(]+/).find((w) => w.length > 2 && !/^the$/i.test(w)) ?? '');
  if (first(c.org) && first(c.org) === first(b.org)) return false;
  return !!(o1 && o2 && !o1.includes(o2) && !o2.includes(o1));
}
/**
 * Whether a find is a different test from every left-out find with its name: another arXiv paper, or another home.
 * A left-out paper often meets its own repository later, so a home against a paper stays known and goes to the run's log.
 */
function otherThanLeftOut(c: { name: string; introduced?: boolean; arxiv?: string; repo?: string; url?: string; site?: string }, mark: string): boolean {
  const rows = leftOut.get(mark) ?? [];
  const ax = (c.arxiv ?? arxivId(c.url) ?? '').replace(/v\d+$/, '');
  const home = newHome(c);
  return rows.length > 0 && rows.every((r) => {
    const theirs = arxivId(r.url);
    if (c.introduced && ax && theirs) return ax !== theirs;
    return !!home && !!ownHome(r.name, r.url);
  });
}
type Lookup = Pick<Partial<Candidate>, 'key' | 'decision' | 'title' | 'feeds' | 'curated' | 'registries' | 'site' | 'dataset'> & { name: string; url?: string; arxiv?: string; repo?: string; org?: string; introduced?: boolean; sameNameAs?: string };
/** Every record (or left-out mark) a find's name matches. */
function namedIds(name: string): string[] {
  const id = knownId(name);
  if (!id) return [];
  const all = spellings(name).flatMap((sp) => knownAll.get(key(sp)) ?? []);
  return [...new Set([id, ...all])];
}
/** The registry id (or left-out mark) for a find, by its paper, a reviewed link or its name. */
export function knownFind(c: Lookup, how?: How): string | undefined {
  const ax = (c.arxiv ?? arxivId(c.url) ?? '').replace(/v\d+$/, '');
  const paper = knownPapers.get(ax);
  if (paper) {
    // One paper can introduce multiple editions or tasks. Prefer a matching name within that paper.
    return namedIds(c.name).find((id) => {
      const b = registryById.get(id);
      return b && catalogPaper(b) === ax;
    }) ?? paper;
  }
  const linked = knownLink(c, how) ?? reviewedFind(c, how);
  if (linked) return linked;
  if (c.url && !ax && !c.introduced && !c.org && !c.repo && !c.site &&
      !c.feeds?.length && !c.curated?.length && !c.registries?.some((r) => r.source !== 'lighteval') &&
      reviewedLightEval.get(c.url) === key(c.name)) return 'left-out:' + key(c.url);
  // known when any record with the name is this test: a left-out mark, or a record it does not differ from
  // A find saved as a namesake of one record has its own paper or repository, so compare it with the others that way too.
  const own = c.sameNameAs ? { ...c, introduced: true } : c;
  const ids = namedIds(c.name);
  const named = ids.find((id) => id.startsWith('left-out:') ? !otherThanLeftOut(own, id) : c.sameNameAs !== id && !otherWithSameName(own, id));
  // among several records with the name, the one whose site or repository the find links
  const owner = named && ownerOf(c);
  return (owner && owner !== c.sameNameAs && ids.includes(owner) ? owner : named) ?? knownSpace(c);
}

/** Saved findings omit the introduction flag. Restore it for a fresh name check unless a source review
 *  needs the original namesake, which a different edition can change. */
export function knownOnRecheck(c: Candidate): string | undefined {
  const twin = reviewedNamesake(c);
  if (twin && c.sameNameAs !== twin) return undefined;
  if (twin || !c.sameNameAs) return knownFind(c);
  return knownFind({ ...c, sameNameAs: undefined, introduced: true });
}
/** The cataloged record a find shares its name with, when the find is a different test. */
export function sameNameAs(c: Lookup, how?: How): string | undefined {
  if (knownFind(c, how)) return undefined;
  return namedIds(c.name).find((id) => !id.startsWith('left-out:'));
}

/** Spellings to try against the registry: "PostTrain Bench v1.1" is PostTrainBench 1.1, "LOCA-Bench 256K" is LOCA-Bench. */
export function spellings(name: string): string[] {
  const noV = name.replace(/\bv(?=\d)/gi, '');
  // a context length or sampling setting after the name
  const noSetting = noV.replace(/\s*[(,]?\s*\b(?:\d+(?:\.\d+)?[kKmM]|(?:pass|avg|maj|best|mean)@\d+|\d+-shot|zero-shot|few-shot)\)?\s*$/i, '').trim();
  // A patch release (1.0.6) belongs to its minor version. Only a separate 1 or 1.0
  // can mean the original. Dropping the last digit of 4.1 would also match 4.0.
  const minor = noSetting.replace(/(\d+\.\d+)\.\d+$/, '$1');
  const original = minor.replace(/[\s-]+1(?:\.0)?$/, '');
  return [...new Set([name, noV, noSetting, minor, original].filter((s) => key(s).length >= 3 && !onlyGeneric(s)))];
}
/** A name in another script can leave only a common word in its key: "中文-Bench" reads "bench". That word names no test. */
function onlyGeneric(name: string): boolean {
  return /^(?:bench|evals?|arena|leaderboard|exam|gym|dataset)$/.test(key(name)) && /[^\p{Script=Latin}\p{Script=Greek}\P{L}]/u.test(name);
}
/** The registry id for a name, if the almanac already catalogs it. */
export function knownId(name: string): string | undefined {
  for (const s of spellings(name)) {
    const id = known.get(key(s));
    if (id) return id;
  }
  return undefined;
}

// ---- stage A ---------------------------------------------------------------------------------------
const NAME = /\b[\w.\-]*(?:Bench|BENCH|bench|Eval|EVAL|Arena|Gym|Exam|Leaderboard)[\w.\-]*\b/g;
export const BARE = /^(bench|benchmark|benchmarks|eval|evals|evaluation|arena|gym|exam|leaderboard|benchmarking)$/i;
const TITLE = /\b(benchmark(?:ing|s)?|leaderboard|evaluation suite|test ?bed|arena|gym)\b/i;
const INTRO =
  /\b(we|this (?:paper|work)) (?:also )?(?:introduce|present|propose|release|construct|build|curate|develop|create)s?\b[^.]{0,160}?\b(benchmark|evaluation suite|test ?bed|leaderboard|arena|eval(?:uation)? (?:set|framework|harness)|dataset)/i;
const METHOD = /\b(we propose a (?:novel )?(?:method|framework|approach|model|algorithm)|achiev\w+ state[- ]of[- ]the[- ]art|outperform\w*)\b/i;
const STUDY = /\b(we benchmark \d+|benchmarking study|empirical (?:benchmark )?study)\b/i;
// a new benchmark usually reports a model sweep: "We evaluate 18 closed- and open-weight models"
export const SWEEP =
  /\b(?:evaluat|test|assess|compar)\w*\s+(?:\d{1,3}|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty)\s+(?:[\w-]+\s+){0,4}?(?:models|LLMs|VLMs|MLLMs|agents|systems)\b/i;
export const GENERAL = /\b(LLMs?|language models?|agents?|agentic|VLMs?|MLLMs?|multimodal|foundation models?|coding|computer[- ]use|reasoning models?|frontier models?|AI[- ](?:systems?|models?|agents?))\b/i;
export const NICHE = /\b(crowd counting|defect detection|pathology|fusion|hardware|FPGA|GPU kernel speed|segmentation of|remote sensing|shampoo|traffic sign)\b/i;
export const KNOWN_ORGS =
  /openai|anthropic|google|deepmind|meta|facebook|microsoft|nvidia|apple|amazon|alibaba|qwen|deepseek|moonshot|zhipu|z-ai|thudm|tencent|bytedance|salesforce|scale|epoch|metr|vals|lmarena|andon|aisi|allenai|ai2|huggingface|stanford|berkeley|princeton|mit|cmu|harvard|oxford|cambridge|tsinghua|peking|ucl|eth/i;
// names that end like a benchmark but are organizations or products
const NOT_BENCHMARKS = new Set(['lmarena', 'designarena', 'evalevalcoalition', 'openeval', 'everyevalever']);

/** Single-token benchmark names: "HackBench", "SWE-bench". The keyword must end the word, so "Example" does not count. */
export function names(text: string): string[] {
  const tail = /(Bench|BENCH|bench|Eval|EVAL|Evals|Arena|Gym|Exam|Leaderboard)(?![a-z])/;
  // a word that starts a compound ("Eval-to-deployment gap") is not a name, but "Arena-Hard" is
  const compound = /^(?:Bench|Eval|Evals|Arena|Gym|Exam|Leaderboard)-[a-z]/;
  return [...new Set((text.match(NAME) ?? []).filter((n) => !BARE.test(n) && tail.test(n) && !compound.test(n) && n.length >= 5 && /[A-Z]/.test(n) && !NOT_BENCHMARKS.has(key(n))))];
}

const LEAD = /^(?:the|a|an|our|new|this|that|its|their|his|her|my|your|every|each|any|some|first|latest|recent|public|private|frontier|hard|harder|own|in-house|internal)$/i;
/** Names of two to four words in running text: "Immigration Bench", "Furniture Assembly Benchmark". */
export function phraseNames(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/((?:[A-Z][\w'’.+-]*\s+){1,3})(Bench|Benchmark|Eval|Arena|Gym|Exam|Leaderboard)\b/g)) {
    const words = m[1].trim().split(/\s+/);
    while (words.length && LEAD.test(words[0])) words.shift();
    if (!words.length || words.every((w) => LEAD.test(w))) continue;
    const n = `${words.join(' ')} ${m[2]}`;
    if (n.length <= 40 && !NOT_BENCHMARKS.has(key(n))) out.add(n);
  }
  return [...out];
}

// "we construct StateBench, a 4-tier long-horizon state-tracking benchmark": the name right after the verb,
// with a benchmark word later in the same sentence
const INTRO_NAME =
  /\b(?:[Ww]e|[Tt]his (?:paper|work))\s+(?:also\s+)?(?:introduce|present|propose|release|construct|build|curate|develop|create)s?\s+(?:the\s+|our\s+)?([A-Z][\w.+-]{2,30}(?:[ ][A-Z0-9][\w.+-]*){0,2})\s*(?:[,(:—–]|\s-\s)[^.]{0,120}?\b(?:benchmark|evaluation suite|test ?bed|leaderboard|arena|dataset|eval)/g;
// "we introduce the Collaborative Intelligence Benchmark, which measures...": a capitalized name that ends in a
// benchmark word, right after the verb
const INTRO_PHRASE =
  /\b(?:[Ww]e|[Tt]his (?:paper|work))\s+(?:also\s+)?(?:introduce|present|propose|release|construct|build|curate|develop|create)s?\s+(?:the\s+|our\s+)?((?:[A-Z][\w'’.+-]*\s+){1,4}(?:Benchmark|Bench|Eval|Arena|Leaderboard|Gym|Exam))\b/g;
/** The benchmark an abstract introduces by name, if it names one. */
export function introName(abstract: string): string | undefined {
  for (const m of abstract.matchAll(INTRO_NAME)) if (!BARE.test(m[1])) return m[1];
  for (const m of abstract.matchAll(INTRO_PHRASE)) if (phraseNames(m[1]).includes(m[1])) return m[1];
  return undefined;
}

// "we introduce RUIBench, comprising 30 manipulation tasks": a name that says benchmark by itself, right after the verb
// and closed by punctuation or a short word, needs no benchmark word after it. "We present SWE-bench results" does not
// count. Added 2026-11-25, after the scan missed RUIBench and HIVE-Bench at 4 points.
const INTRO_BENCH =
  /\b(?:[Ww]e|[Tt]his (?:paper|work))\s+(?:also\s+)?(?:introduce|present|propose|release|construct|build|curate|develop|create)s?\s+(?:the\s+|our\s+)?([\w.+-]+(?:[ ][A-Z0-9][\w.+-]*){0,2}?)(?=\s*[,(:;—–]|\s+-\s|\.(?:\s|$)|\s+(?:to|that|which|with|for)\b|$)/g;
// a Gym named this way is a training environment more often than a test (MobileGym-Lite, TeleGym in November 2026)
const TEST_TAIL = /(?:Bench|BENCH|bench|Eval|EVAL|Evals|Arena|Exam|Leaderboard)(?![a-z])/;
/** The Bench-style name an abstract introduces with no benchmark word after it, if there is one. */
export function introBench(abstract: string): string | undefined {
  for (const m of abstract.matchAll(INTRO_BENCH)) if (names(m[1]).some((n) => TEST_TAIL.test(n))) return m[1];
  return undefined;
}

/**
 * A paper's benchmark name: a Bench-style name its abstract introduces when the title's head is not one, else the
 * part before the colon when it is short, else a Bench-style name in the title, else the name the abstract
 * introduces, else the title. "GeoFaham: Multi-Agent Geospatial Analytics" introduces GeoFaham-Bench, and
 * "One Assistant, Many Memories: Benchmarking..." introduces GroupAssistBench.
 */
export function paperName(title: string, abstract = ''): string {
  const head = title.split(':')[0].trim();
  // "To benchmark these capabilities, we introduce HH-Bench, comprising 12 tasks" names the find HH-Bench, not Heave-Ho
  const intro = introName(abstract) ?? introBench(abstract);
  if (intro && benchLike(intro) && !benchLike(head)) return intro;
  if (head !== title && head.length <= 40 && head.split(/\s+/).length <= 4) return head;
  return names(title)[0] ?? intro ?? title;
}

// ---- launch posts ----------------------------------------------------------------------------------
const VERB = String.raw`(?:[Ii]ntroduc|[Rr]eleas|[Ll]aunch|[Aa]nnounc|[Uu]nveil|[Oo]pen[- ][Ss]ourc|[Dd]ebut)\w*`;
const LAUNCH_NAME = String.raw`([A-Z][\w.+-]{1,30}(?:[ ][A-Z0-9][\w.+-]*){0,2}|[a-z][a-z0-9]*(?:-[a-z0-9]+)*-(?:bench|eval)s?)`;
const LAUNCH = new RegExp(String.raw`\b${VERB}\s+(?:the\s+|our\s+)?${LAUNCH_NAME}(?![\w.+-])(?:\s+v?\d[\w.]*)?`, 'g');
// what follows a name that does not say benchmark itself: "GDPx, an agentic capability benchmark", "LifeVal, new benchmark"
const APPOSITIVE = /^\s*(?:,|:|—|–|\(|is)?\s*(?:(?:a|an|our|the)\s+)?(?:new\s+)?(?:(?!which\b|that\b|who\b|and\b|but\b|to\b|on\b|in\b)[\w-]+\s+){0,4}?(?:benchmark|eval|evaluation|leaderboard)s?\b/i;
const NEW_NAME = /\b(?:our|a|the|their|its)\s+new\s+([A-Z][\w.+-]{1,30})\s+(?:benchmark|eval|evaluation|leaderboard|suite)\b/g;
const benchLike = (n: string) => names(n).length > 0 || /-(?:bench|eval)s?$/.test(n) || phraseNames(n).includes(n);
const NOT_LAUNCHES = /^(?:AI|LLMs?|GPT|Claude|Gemini|Today|Our|This|The|New|We)$/;

/**
 * The benchmarks a launch post or an announcement introduces: "Today we're releasing GDPx, a benchmark for...",
 * "We're releasing StateBench so researchers can...", "OpenAI unveils LifeVal, new benchmark...". A post title
 * like "GDPx: Measuring Frontier Model Capabilities" counts when the text calls the name a benchmark.
 */
export function launchNames(text: string, title = ''): string[] {
  const out = new Set<string>();
  const head = title.split(/\s*[:—–|]\s*/)[0].trim();
  if (head && head !== title.trim() && head.length <= 40 && head.split(/\s+/).length <= 4) {
    const esc = head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (benchLike(head) || new RegExp(String.raw`\b${esc}\b\s*(?:is|,)\s+(?:a|an|our)\s+(?:new\s+)?(?:[\w-]+\s+){0,4}?(?:benchmark|eval|evaluation|leaderboard)`, 'i').test(text))
      out.add(head);
  }
  for (const m of text.matchAll(LAUNCH)) {
    const n = m[1].trim();
    if (NOT_LAUNCHES.test(n) || BARE.test(n)) continue;
    if (benchLike(n) || APPOSITIVE.test(text.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 90))) out.add(n);
  }
  for (const m of text.matchAll(NEW_NAME)) if (!NOT_LAUNCHES.test(m[1])) out.add(m[1]);
  return [...out];
}

export function stageA(title: string, abstract: string, hasArtifact: boolean): number {
  let s = 0;
  const titleNames = names(title);
  if (titleNames.length) s += 3;
  if (TITLE.test(title)) s += 2;
  const intro = abstract.match(INTRO);
  // "we introduce RUIBench, comprising..." counts like an introduction that names its benchmark
  const bench = intro ? undefined : introBench(abstract);
  if (intro || bench) {
    s += 3;
    // the abstract names what it introduces. "the Collaborative Intelligence Benchmark" counts like "StateBench".
    if (bench || names(intro![0]).length || introName(abstract)) s += 1;
    // and tests a set of models on it (added 2026-11-04, after the scan missed that benchmark at 3 points)
    if (SWEEP.test(abstract)) s += 1;
  }
  if (hasArtifact) s += 1;
  if (METHOD.test(abstract) && !intro && !bench && !TITLE.test(title) && !titleNames.length) s -= 2;
  if (STUDY.test(abstract)) s -= 2;
  return s;
}

const PLACEHOLDER = /\b(test|tests|testing|demo|example|sample|toy|smoke|dummy|stub|victim|tmp|temp|hello|debug|scratch|wip|playground|my[-_]?first)\b/i;
/** Stage A for an entry on a hub of runnable task sets (Harbor, Prime Intellect), from its slug and description. */
export function hubStageA(slug: string, description: string): number {
  const name = slug.replace(/[-_]+/g, ' ');
  let s = 1; // the hub packages it with a verifier, so it runs
  if (/bench|eval|arena|gym|exam|leaderboard/i.test(slug)) s += 3;
  if (/\b(benchmark|evaluation|evals?|leaderboard|test set|held-out|tasks?)\b/i.test(description)) s += 2;
  if (/\b\d[\d,.]*k?\s+(?:[\w/-]+\s+){0,5}(?:tasks|problems|questions|environments|challenges|scenarios|instances)\b/i.test(description)) s += 1;
  if (PLACEHOLDER.test(name) || /\b(stubbed|placeholder|do not use|scratch)\b/i.test(description) || description.trim().length < 25) s -= 5;
  return s;
}

// ---- stage B ---------------------------------------------------------------------------------------
// A dedicated benchmark website or research launch page (not a social post, paper index, or generic /content/ page)
// counts as a live published artifact alongside a GitHub repo or Hugging Face dataset. Added 2026-12-03 after private
// benchmarks launched on X with live sites (MisalignmentBench, Frontier PostTrain, IndustrialBench) capped at 7.
const NON_SITE_URL =
  /^https?:\/\/(?:[\w-]+\.)?(?:x\.com|twitter\.com|bsky\.app|arxiv\.org|openreview\.net|reddit\.com|news\.ycombinator\.com)\/|^https?:\/\/huggingface\.co\/papers\/|\/content\//i;
const hasSite = (url: string) => /^https?:\/\//i.test(url) && !NON_SITE_URL.test(url);
// Hosted evaluation platforms and benchmark hubs: linking a runnable eval or live board on one of these earns an extra
// platform signal even when first discovered on X or in a paper (before a registry reader crawls it).
const EVAL_PLATFORM =
  /^https?:\/\/(?:[\w-]+\.)?(?:kaggle\.com\/benchmarks|harborframework\.com|primeintellect\.ai|tinker\.thinkingmachines\.ai|thinkingmachines\.ai\/tinker|huggingface\.co\/(?:datasets|spaces)\/|inspect\.ai-safety-institute\.org\.uk|fireworks\.ai\/specialized-intelligence-index|vals\.ai\/benchmarks|lmarena\.ai|arena\.ai|epoch\.ai\/benchmarks|crfm\.stanford\.edu\/helm|rank\.opencompass\.org\.cn|github\.com\/(?:UKGovernmentBEIS\/inspect_evals|laude-institute\/harbor|open-compass\/|EleutherAI\/lm-evaluation-harness))/i;
const hasEvalPlatform = (c: Candidate) => EVAL_PLATFORM.test(c.url) || (!!c.repo && EVAL_PLATFORM.test(c.repo));

export function stageB(c: Candidate): number {
  let s = 0;
  if (c.stageA >= 5) s += 3;
  if (c.repo || c.url.includes('huggingface.co/datasets') || hasSite(c.url) || (!!c.site && hasSite(c.site)) || c.curated.length) s += 2;
  // a link the authors label as their leaderboard is a live board too: the inclusion bar asks for published scores,
  // and a paper alone stops at 7 (PhysicalHarm, 2026-12)
  if (!c.registries.length && (hasEvalPlatform(c) || (!!c.site && hasSite(c.site)))) s += 2;
  if (c.general) s += 2;
  if (c.niche) s -= 3;
  if (KNOWN_ORGS.test(`${c.org ?? ''} ${c.repo ?? ''}`)) s += 2;
  if ((c.upvotes ?? 0) >= 20 || (c.stars ?? 0) >= 25) s += 2;
  if ((c.upvotes ?? 0) >= 200 || (c.stars ?? 0) >= 250) s += 2;
  if (new Set(c.feeds).size >= 2) s += 2;
  if (c.curated.length) s += 4;
  if (c.registries.length) s += 6;
  return s;
}

// ---- store -----------------------------------------------------------------------------------------
export const storePath = dataPath('discovered.json');
const store: Store = existsSync(storePath) ? readJson<Store>(storePath) : { updated: null, items: [] };
/** Lists from the last run of each registry, for telling a new entry from one already seen. */
export const seen: Record<string, string[]> = store.seen ?? {};
export const byKey = new Map<string, Candidate>();
/** The finds a reader added or confirmed in this run, so a dry run can list every one, unchanged or not. */
export const touched = new Set<Candidate>();
// A name can belong to several papers or publishers. Never let a name alias
// overwrite a stored key, including when the queue reloads in score order.
const byName = new Map<string, Set<Candidate>>();
function rememberCandidate(c: Candidate) {
  byKey.set(c.key, c);
  const name = key(c.name);
  if (!name) return;
  const matches = byName.get(name) ?? new Set<Candidate>();
  matches.add(c);
  byName.set(name, matches);
}
for (const c of store.items) rememberCandidate(c);

function pendingPaper(c: Find) {
  if (c.arxiv) return { source: 'arxiv', key: c.arxiv.replace(/v\d+$/, '') };
  const { at } = paperLocation('', c.url);
  return 'source' in at ? at : undefined;
}

function pendingMatch(c: Find, how: How): Candidate | undefined {
  const matches = new Set(byName.get(key(c.name)));
  const direct = byKey.get(c.key);
  if (direct) matches.add(direct);
  const possible: Candidate[] = [];
  const paper = pendingPaper(c);
  const repo = repoKey(c.repo);
  const org = orgKey(c.org);
  for (const other of matches) {
    if (byKey.get(other.key) !== other || reviewedFind(other)) continue;
    const oldPaper = pendingPaper(other);
    const sameSource = paper && oldPaper && paper.source === oldPaper.source;
    const oldRepo = repoKey(other.repo);
    if (sameSource && paper.key !== oldPaper.key) continue;
    if (repo && oldRepo && repo !== oldRepo) continue;
    if (c.url === other.url || sameSource || (repo && repo === oldRepo)) return other;
    // A roundup may name its own publisher. Compare makers only for original
    // announcements. A different source by itself is useful corroboration.
    const oldOrg = orgKey(other.org);
    if (c.introduced && !how.curated && other.feeds.length && org && oldOrg &&
        !org.includes(oldOrg) && !oldOrg.includes(org)) continue;
    possible.push(other);
  }
  // A bare mention cannot choose between two namesakes.
  return possible.length === 1 ? possible[0] : undefined;
}

function availableKey(requested: string): string {
  const previous = byKey.get(requested);
  if (!previous || reviewedFind(previous)) return requested;
  let n = 2;
  while (byKey.has(requested + ':' + n)) n++;
  return requested + ':' + n;
}

/** Adds a find to the queue, or more evidence to a find already there. Names already cataloged are skipped. */
function upsert(c: Find, how: How): { known: string } | { candidate: Candidate } {
  const k = knownFind(c, how);
  if (k) return { known: k };
  const twin = sameNameAs(c, how);
  const cur: Candidate = pendingMatch(c, how) ?? {
    key: availableKey(c.key), name: c.name, title: c.title, url: c.url, first: TODAY, last: TODAY,
    feeds: [], curated: [], registries: [], stageA: 0, general: false, niche: false, score: 0, decision: 'watch',
  };
  cur.last = TODAY;
  // Re-reading the same AINews issue can correct a citation previously taken from
  // the start of a mixed bullet. Leave candidates with independent evidence alone.
  if (how.curated?.source === 'AINews' && cur.curated.length === 1 && cur.curated[0].source === 'AINews' &&
      cur.curated[0].url === how.curated.url && cur.key === c.key && !cur.feeds.length && !cur.registries.length &&
      !cur.arxiv && !cur.repo && !cur.site && !cur.dataset &&
      (cur.url === how.curated.url || /^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/\w+\/status\/\d+/.test(cur.url)))
    cur.url = c.url;
  // a find first listed under its paper title takes the name a later source gives it
  if (cur.name === cur.title && c.name !== c.title && c.name !== cur.name) cur.name = c.name;
  // and a paper first listed under its system's name ("GeoFaham") takes the benchmark's name ("GeoFaham-Bench")
  else if (c.key === cur.key && c.name !== c.title && benchLike(c.name) && !benchLike(cur.name)) cur.name = c.name;
  if (twin) cur.sameNameAs = twin;
  // A curated listing on another site can name its own publisher as the maker.
  // Keep a Space owner confirmed by both the original feed and the URL.
  const spaceOwner = cur.org && cur.feeds.includes('Hugging Face Spaces') &&
    cur.url.startsWith('https://huggingface.co/spaces/' + cur.org + '/');
  if (c.org && !(how.curated && spaceOwner && cur.url !== c.url)) cur.org = c.org;
  if (c.repo) cur.repo = c.repo;
  if (c.site) cur.site = c.site;
  if (c.dataset) cur.dataset = c.dataset;
  if (c.arxiv) cur.arxiv = c.arxiv;
  if (c.upvotes !== undefined) cur.upvotes = c.upvotes;
  if (c.stars !== undefined) cur.stars = c.stars;
  cur.stageA = Math.max(cur.stageA, c.stageA ?? 0);
  cur.general ||= !!c.general;
  cur.niche ||= !!c.niche;
  if (how.feed && !cur.feeds.includes(how.feed)) cur.feeds.push(how.feed);
  if (how.curated && !cur.curated.some((s) => s.url === how.curated!.url)) cur.curated.push(how.curated);
  if (how.registry && !cur.registries.some((s) => s.source === how.registry!.source)) cur.registries.push(how.registry);
  rememberCandidate(cur);
  touched.add(cur);
  return { candidate: cur };
}

// ---- papers for cataloged benchmarks -----------------------------------------------------------------
// A benchmark often joins the catalog through its leaderboard or launch post and gets its paper later. When a
// reader meets a paper that introduces a cataloged name, and the record has no paper link, the paper waits on the
// New page for a person to check and link it.
const paperFinds = new Map((store.papers ?? []).map((p) => [p.arxiv, p]));
function notePaper(id: string, c: Find, source: string) {
  const ax = c.arxiv ?? arxivId(c.url);
  const b = registryById.get(id);
  if (!c.introduced || !ax || !b || b.links?.paper || knownPapers.has(ax)) return;
  const cur = paperFinds.get(ax) ?? { benchmark: id, arxiv: ax, title: c.title, url: `https://arxiv.org/abs/${ax}`, source, first: TODAY, last: TODAY };
  cur.last = TODAY;
  paperFinds.set(ax, cur);
}
/** The papers still waiting: their record has no paper link yet, and a reader saw them in the last 30 days. */
export function papersForCatalog(pending: Iterable<PaperFind> = paperFinds.values()): PaperFind[] {
  return [...pending]
    .filter((p) => !knownPapers.has(p.arxiv) && registryById.has(p.benchmark) && !registryById.get(p.benchmark)!.links?.paper && p.last >= daysAgo(30))
    .sort((a, b) => b.last.localeCompare(a.last));
}

// ---- readers ---------------------------------------------------------------------------------------
const UA = 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)';
export interface FetchOptions {
  /** For externally suggested links, reject redirects to destinations we did not check. */
  redirect?: RequestRedirect;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  /** Milliseconds for one attempt. */
  timeout?: number;
  tries?: number;
  /** Milliseconds before the first retry. Later retries wait longer. */
  wait?: number;
}

/** What one source reported in this run. */
export interface Tally {
  read: number;
  candidates: number;
  known: number;
  notes: string[];
}

/**
 * The handle a reader runs with. Its requests stop when the reader's time is up, and finds that arrive
 * after that are dropped, so a slow source cannot hold up the run or write a half-read list to the store.
 */
export function makeReader(id: string, signal: AbortSignal) {
  const cands = new Set<Candidate>();
  const knownIds = new Set<string>();
  const tally: Tally = { read: 0, candidates: 0, known: 0, notes: [] };
  const remembered: Record<string, string[]> = {};
  let open = true;

  async function request(url: string, o: FetchOptions = {}): Promise<Response> {
    if (pausedURL(url)) throw new Error('Automated reads paused pending permission');
    const github = new URL(url).origin === 'https://api.github.com';
    let last: unknown;
    for (let i = 0; i < (o.tries ?? 2); i++) {
      if (signal.aborted) break;
      try {
        const send = () => fetch(url, {
          method: o.method,
          redirect: o.redirect,
          body: o.body,
          headers: { 'user-agent': UA, ...(o.headers ?? {}) },
          signal: AbortSignal.any([signal, AbortSignal.timeout(o.timeout ?? 45_000)]),
        });
        const res = await (github ? githubRequest(send, signal, message => tally.notes.push(message)) : send());
        if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status} from ${url}`);
        if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} from ${url}`), { fatal: true });
        return res;
      } catch (e) {
        last = e;
        if ((e as { fatal?: boolean }).fatal || signal.aborted) break;
        if (i + 1 < (o.tries ?? 2)) await sleep((o.wait ?? 1500) * (i + 1), undefined, { signal });
      }
    }
    throw last ?? new Error(`stopped before ${url}`);
  }

  return {
    id,
    signal,
    tally,
    request,
    text: async (url: string, o?: FetchOptions) => (await request(url, o)).text(),
    json: async <T>(url: string, o?: FetchOptions) => (await (await request(url, o)).json()) as T,
    bytes: async (url: string, o?: FetchOptions) => Buffer.from(await (await request(url, o)).arrayBuffer()),
    /** Counts items read from the source, found or not. */
    read(n = 1) {
      tally.read += n;
    },
    note(s: string) {
      tally.notes.push(s);
    },
    /** Records a find with its attribution (feed, curated or registry). */
    add(c: Find, how: How) {
      if (!open) return;
      const r = upsert(c, how);
      if ('known' in r) {
        knownIds.add(r.known);
        // dropped for its name alone, although it links a home that no record links: say so, so a person can compare the two
        const home = newHome(c);
        if (home) tally.notes.push(`${c.name} (${home}) counted as ${r.known} by name only`);
        notePaper(r.known, c, id);
      } else cands.add(r.candidate);
      tally.candidates = cands.size;
      tally.known = knownIds.size;
    },
    /**
     * Entries that are new since the last run. On a source's first run there is no stored list, so
     * `before` supplies the entries it had at the start of the window. Without it, the first run only
     * records a baseline. Call `remember` once the new entries are added.
     */
    async fresh(name: string, ids: string[], before?: () => Promise<string[]>): Promise<string[]> {
      let prev = seen[name];
      if (!prev) {
        prev = ids;
        if (before)
          try {
            prev = await before();
          } catch (e) {
            tally.notes.push(`no history for a first-run baseline (${(e as Error).message})`);
          }
        else tally.notes.push('first run: recorded a baseline');
      }
      const old = new Set(prev);
      return ids.filter((x) => !old.has(x));
    },
    remember(name: string, ids: string[]) {
      if (ids.length) remembered[name] = ids;
    },
    /** Ends the reader. Lists are stored only when it finished in time. */
    close(finished: boolean) {
      open = false;
      if (finished) Object.assign(seen, remembered);
    },
  };
}
export type Reader = ReturnType<typeof makeReader>;

// ---- small helpers ---------------------------------------------------------------------------------
export const isoDate = (s: string | undefined | null): string => {
  const d = new Date(s ?? '');
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};
/** "agent_bash_reliability" to "Agent Bash Reliability". */
export const humanize = (slug: string) => slug.replace(/[_]+/g, ' ').replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
export const githubRepo = (url: string) => url.match(/^https?:\/\/github\.com\/[\w.-]+\/[\w.-]+/)?.[0].replace(/\.git$/, '');
