// Paper feeds: Hugging Face Daily Papers, the arXiv API, MiniConf virtual proceedings (NeurIPS, ICML, ICLR, CVPR),
// ACL Anthology proceedings (ACL, EMNLP, NAACL, EACL), and the NeurIPS Evaluations and Datasets track on OpenReview.
import { noteAudit } from './audits.ts';
import { key, daysAgo } from '../util.ts';
import { DAYS, FROM, TODAY, GENERAL, NICHE, SWEEP, seen, stageA, paperName, isoDate, arxivId, githubRepo, type How, type Reader } from './core.ts';
import { decode, stripTags } from './text.ts';

const ARTIFACT_LINK = /https?:\/\/(?!arxiv\.org\/)(?:github\.com|huggingface\.co\/(?:datasets|spaces)|[a-z0-9.-]+\.[a-z]{2,}\/\S)/i;

/** Stage A for HF Daily Papers: high-upvote model sweeps with an artifact link pass even without "benchmark". */
export function hfPaperStageA(title: string, abs: string, upvotes: number, hasArtifactLink: boolean): number {
  const raw = stageA(title, abs, hasArtifactLink);
  if (raw < 5 && upvotes >= 15 && SWEEP.test(abs) && hasArtifactLink) return 5;
  return raw;
}

export async function hfDailyPapers(r: Reader) {
  type P = { paper: { id: string; title: string; summary: string; upvotes?: number; githubRepo?: string; githubStars?: number; projectPage?: string; organization?: { name?: string; fullname?: string } }; title?: string; summary?: string };
  for (let d = 0; d <= DAYS; d++) {
    const list = await r.json<P[]>(`https://huggingface.co/api/daily_papers?date=${daysAgo(d)}&limit=100`).catch(() => [] as P[]);
    r.read(list.length);
    for (const it of list) {
      const p = it.paper;
      const title = it.title ?? p.title;
      const abs = it.summary ?? p.summary ?? '';
      // a paper that audits a cataloged benchmark goes to its own queue, whatever its Stage A score
      noteAudit({ key: `https://arxiv.org/abs/${p.id}`, title, text: abs, url: `https://arxiv.org/abs/${p.id}`, source: 'Hugging Face papers', date: daysAgo(d) });
      const hasLink = !!(p.githubRepo || p.projectPage || ARTIFACT_LINK.test(abs));
      const a = hfPaperStageA(title, abs, p.upvotes ?? 0, hasLink);
      if (a < 5) continue;
      const name = paperName(title, abs);
      const repo = p.githubRepo ?? githubRepo((abs.match(/https?:\/\/github\.com\/[\w.-]+\/[\w.-]+/) ?? [])[0]?.replace(/[.)]+$/, '') ?? '');
      r.add(
        {
          key: p.id,
          name,
          introduced: name !== title,
          title,
          url: `https://huggingface.co/papers/${p.id}`,
          arxiv: p.id,
          org: p.organization?.fullname ?? p.organization?.name,
          repo,
          upvotes: p.upvotes,
          stars: p.githubStars,
          stageA: a,
          general: GENERAL.test(`${title} ${abs}`),
          niche: NICHE.test(`${title} ${abs}`),
        },
        { feed: 'hf' },
      );
    }
  }
}

// The AI categories, read whole. Until 2026-11-23 these were the only ones. A replay of November (every record released
// that month hidden) found 14 more of its benchmarks once the wider categories below were added, among them RoboARCade,
// ManiLadder, HandWorldBench and MotoVerse, whose papers list only robotics or vision categories.
export const ARXIV_CORE = ['cs.CL', 'cs.AI', 'cs.LG', 'cs.SE'];
// Wider categories, where most benchmark papers test narrow models. A paper only in these counts when it tests the
// kinds of models the almanac covers (WIDE_GENERAL). eess.IV (image and video processing) is left out, since it holds
// mostly imaging methods.
export const ARXIV_WIDE = ['cs.CV', 'cs.RO', 'cs.SD', 'eess.AS', 'cs.MA', 'cs.IR', 'cs.CR', 'cs.HC', 'q-bio.QM', 'q-bio.BM', 'q-bio.GN'];
export const WIDE_GENERAL = new RegExp(
  `${GENERAL.source}|\\b(vision[- ]language(?:[- ]action)?|VLAs?|embodied (?:agents?|AI)|generalist (?:robot )?polic(?:y|ies)|robot foundation models?|world models?|(?:speech|audio|protein|DNA|genomic|single-cell) (?:language |foundation )?models?|LALMs?|SLMs?|omni(?:-modal)? models?)\\b`,
  'i',
);

/** Builds the primary benchmark query across all categories plus a tight core-AI secondary query for hidden-title evals. */
export function arxivQueries(from = FROM, today = TODAY): { q: string; max: number }[] {
  const window = `submittedDate:[${from.replace(/-/g, '')}0000 TO ${today.replace(/-/g, '')}2359]`;
  const allCats = [...ARXIV_CORE, ...ARXIV_WIDE].map((c) => `cat:${c}`).join(' OR ');
  const coreCats = ARXIV_CORE.map((c) => `cat:${c}`).join(' OR ');
  return [
    { q: `(ti:benchmark OR abs:benchmark) AND (${allCats}) AND ${window}`, max: 8000 },
    { q: `(abs:"leaderboard" OR abs:"evaluation suite" OR abs:"testbed" OR abs:"eval suite") AND (${coreCats}) AND ${window}`, max: 2000 },
  ];
}

/**
 * The leaderboard or benchmark site that an arXiv entry's comment field links, when the comment labels the link that
 * way ("Leaderboard: https://physicalharm.pages.dev/"). Authors put these links in the comment and leave them out of
 * the abstract. A link labeled only as a project page does not count, since method papers carry those. GitHub links
 * are left to the reader's own GitHub rule. Added 2026-12-11 after PhysicalHarm scored 4 at stage A with a live board.
 */
export function arxivCommentBoard(entry: string): string | undefined {
  const comment = decode(((entry.match(/<arxiv:comment[^>]*>([\s\S]*?)<\/arxiv:comment>/) ?? [])[1] ?? '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ');
  let from = 0;
  for (const m of comment.matchAll(/https?:\/\/[^\s<>"']+/g)) {
    // the label is the clause that leads up to the link: "53 pages. Leaderboard: <link> ; Code: <link>"
    const label = comment.slice(from, m.index).split(/[.;,|]\s/).pop() ?? '';
    from = m.index + m[0].length;
    const url = cleanAbstractUrl(m[0]);
    if (!/\b(?:leaderboards?|benchmarks?(?!\s+track))\b/i.test(label)) continue;
    if (NON_PROJECT_SITE.test(url) || !/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/|$)/i.test(url)) continue;
    return url;
  }
  return undefined;
}

export async function arxiv(r: Reader) {
  // the arXiv API terms ask for no more than one request every three seconds, and slices of at most 2,000 results.
  // A three-day window holds about 400 papers. A long window pages on, up to 8,000.
  const PAGE = 1000;
  const entries: string[] = [];
  let reqs = 0;
  for (const { q, max } of arxivQueries(FROM, TODAY)) {
    for (let start = 0; start < max; start += PAGE) {
      if (reqs++) await new Promise((res) => setTimeout(res, 3500));
      const url = `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(q)}&sortBy=submittedDate&sortOrder=descending&start=${start}&max_results=${PAGE}`;
      const xml = await r.text(url, { timeout: 90_000, tries: 4, wait: 5000 });
      const page = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);
      entries.push(...page);
      const total = Number((xml.match(/<opensearch:totalResults[^>]*>(\d+)/) ?? [])[1] ?? 0);
      if (page.length < PAGE || start + PAGE >= total) break;
    }
  }
  const text = (s: string) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  const seenIds = new Set<string>();
  for (const e of entries) {
    const id = (e.match(/<id>https?:\/\/arxiv\.org\/abs\/([^<v]+)/) ?? [])[1];
    const title = text((e.match(/<title>([\s\S]*?)<\/title>/) ?? [])[1] ?? '');
    const abs = text((e.match(/<summary>([\s\S]*?)<\/summary>/) ?? [])[1] ?? '');
    if (!id || !title || seenIds.has(id)) continue;
    seenIds.add(id);
    r.read();
    // a paper outside the AI categories counts only when it tests language, multimodal, agent or foundation models
    const paperCats = [...e.matchAll(/<category[^>]*\bterm="([^"]+)"/g)].map((c) => c[1]);
    if (!paperCats.some((c) => ARXIV_CORE.includes(c)) && !WIDE_GENERAL.test(`${title} ${abs}`)) continue;
    noteAudit({ key: `https://arxiv.org/abs/${id}`, title, text: abs, url: `https://arxiv.org/abs/${id}`, source: 'arXiv', date: (e.match(/<published>(\d{4}-\d\d-\d\d)/) ?? [])[1] });
    // a leaderboard link in the comment field is a public artifact, like a GitHub or Hugging Face dataset link
    const board = arxivCommentBoard(e);
    const a = stageA(title, abs, /github\.com|huggingface\.co\/datasets/.test(e) || !!board);
    if (a < 5) continue;
    const repo = githubRepo((abs.match(/https?:\/\/github\.com\/[\w.-]+\/[\w.-]+/) ?? [])[0]?.replace(/[.)]+$/, '') ?? '');
    const name = paperName(title, abs);
    r.add(
      { key: id, name, introduced: name !== title, title, url: `https://arxiv.org/abs/${id}`, arxiv: id, repo, site: board, stageA: a, general: WIDE_GENERAL.test(`${title} ${abs}`), niche: NICHE.test(`${title} ${abs}`) },
      { feed: 'arxiv' },
    );
  }
}

/** Years to scan for conference proceedings: defaults to [curYear, curYear - 1], overridable via CONF_YEARS=2024,2025,2026. */
export function conferenceYears(curYear = Number(TODAY.slice(0, 4)), env = process.env.CONF_YEARS): number[] {
  if (env?.trim()) {
    const parsed = [
      ...new Set(
        env
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((y) => Number.isInteger(y) && y >= 2000 && y <= 2100),
      ),
    ].sort((a, b) => b - a);
    if (parsed.length) return parsed;
  }
  return [curYear, curYear - 1];
}

/** Strips trailing punctuation and LaTeX closing braces (e.g. `\url{https://...}` or `\href{...}{...}`) from URLs. */
export function cleanAbstractUrl(url: string): string {
  return url.replace(/}.*$/, '').replace(/[)\]}>.,;:!?'"`]+$/, '');
}

const NON_PROJECT_SITE =
  /^https?:\/\/(?:[\w-]+\.)?(?:arxiv\.org|openreview\.net|github\.com|neurips\.cc|icml\.cc|iclr\.cc|thecvf\.com|aclanthology\.org|doi\.org|creativecommons\.org|orcid\.org)(?:\/|$)/i;

/** Extracts cleaned GitHub repo, project site, and arXiv ID from a conference paper abstract. */
export function extractAbstractLinks(abstract: string): { repo?: string; site?: string; arxiv?: string } {
  const urls = [...abstract.matchAll(/https?:\/\/[^\s<>"']+/g)].map((m) => cleanAbstractUrl(m[0])).filter(Boolean);
  let repo: string | undefined;
  let site: string | undefined;
  for (const u of urls) {
    if (!repo) {
      const r = githubRepo(u);
      if (r) {
        repo = r;
        continue;
      }
    }
    if (!site && !NON_PROJECT_SITE.test(u) && /^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/|$)/i.test(u)) {
      site = u;
    }
  }
  const arxiv = arxivId(abstract);
  return { ...(repo ? { repo } : {}), ...(site ? { site } : {}), ...(arxiv ? { arxiv } : {}) };
}

export type MiniconfKind = 'award' | 'oral' | 'highlight' | 'spotlight' | 'poster';

export interface MiniconfPaper {
  id: string;
  year: number;
  title: string;
  abstract: string;
  url: string;
  kind: MiniconfKind;
  trackLabel?: string;
}

export type NeuripsVirtualPaper = MiniconfPaper;

const KIND_RANK: Record<MiniconfKind, number> = { award: 4, oral: 3, highlight: 2, spotlight: 2, poster: 1 };
const CURATED_KIND_LABEL: Partial<Record<MiniconfKind, string>> = {
  award: 'Award Candidate',
  oral: 'Oral',
  highlight: 'Highlight',
  spotlight: 'Spotlight',
};

const normalizeConfTitle = (title: string) =>
  title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Extracts all satellite location slugs (e.g. sydney, atlanta, paris, san-diego, mexico-city) from a MiniConf page. */
export function extractMiniconfLocs(html: string, year: number): string[] {
  const locs = new Set<string>();
  for (const m of html.matchAll(new RegExp(`/virtual/${year}/loc/([a-z0-9-]+)/`, 'gi'))) {
    locs.add(m[1].toLowerCase());
  }
  return [...locs];
}

/** Discovers spotlight, highlight, award-candidate, and Evaluations & Datasets / Datasets & Benchmarks track slugs from MiniConf HTML. */
export function extractMiniconfTracks(
  html: string,
  year: number,
): { spotlights: string[]; highlights: string[]; awardCandidates: string[]; evalTracks: { slug: string; label: string }[] } {
  const spotlights: string[] = [];
  const highlights: string[] = [];
  const awardCandidates: string[] = [];
  const evalTracks: { slug: string; label: string }[] = [];
  const seenSpot = new Set<string>();
  const seenHigh = new Set<string>();
  const seenAward = new Set<string>();
  const seenEval = new Set<string>();
  for (const m of html.matchAll(new RegExp(`/virtual/${year}/(?:loc/[a-z0-9-]+/)?events/([a-z0-9_-]+)`, 'gi'))) {
    const slug = m[1];
    const lo = slug.toLowerCase();
    if (/spotlight/.test(lo) && !seenSpot.has(lo)) {
      seenSpot.add(lo);
      spotlights.push(slug);
    } else if (/highlight/.test(lo) && !seenHigh.has(lo)) {
      seenHigh.add(lo);
      highlights.push(slug);
    } else if (/award[-_]?candidates?/.test(lo) && !seenAward.has(lo)) {
      seenAward.add(lo);
      awardCandidates.push(slug);
    } else if (/(?:evaluations?-datasets?|datasets?-benchmarks?)/.test(lo) && !seenEval.has(lo)) {
      seenEval.add(lo);
      const label = /evaluations?-datasets?/.test(lo) ? 'Evaluations & Datasets' : 'Datasets & Benchmarks';
      evalTracks.push({ slug, label });
    }
  }
  return { spotlights, highlights, awardCandidates, evalTracks };
}

/**
 * Parses Oral, Spotlight, Highlight, Award Candidate, and Track Poster paper cards from MiniConf /virtual/<year>/events/* HTML pages
 * (allowed by robots.txt on neurips.cc, icml.cc, iclr.cc, and cvpr.thecvf.com; avoids disallowed /static/* paths).
 * Restricts cards to /(oral|poster)/<id> links so workshop/tutorial/social cards are ignored.
 */
export function parseMiniconfVirtualHtml(
  html: string,
  host: string,
  kind: MiniconfKind = 'oral',
  year?: number,
  trackLabel?: string,
): MiniconfPaper[] {
  const abstracts = new Map<string, string>();
  for (const m of html.matchAll(/<div\b[^>]*class="abstract-text"[^>]*id="abstract-(\d+)"[^>]*>([\s\S]*?)<\/div>/gi)) {
    abstracts.set(m[1], decode(stripTags(m[2])).replace(/\s+/g, ' ').trim());
  }
  const out: MiniconfPaper[] = [];
  const seenIds = new Set<string>();
  for (const m of html.matchAll(
    /<h3\b[^>]*class="event-title"[^>]*>\s*<a\b[^>]*href="(\/virtual\/(\d{4})\/(?:loc\/[a-z0-9-]+\/)?(?:oral|poster)\/(\d+))"[^>]*>([\s\S]*?)<\/a>/gi,
  )) {
    const [, path, hrefYear, id, rawTitle] = m;
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    const title = decode(stripTags(rawTitle)).replace(/\s+/g, ' ').trim();
    if (!title) continue;
    out.push({
      id,
      year: year ?? Number(hrefYear),
      title,
      abstract: abstracts.get(id) ?? '',
      url: `https://${host}${path}`,
      kind,
      ...(trackLabel ? { trackLabel } : {}),
    });
  }
  return out;
}

/**
 * Parses Highlight / Award paper rows from MiniConf /virtual/<year>/awards_detail HTML pages
 * (used by CVPR 2024–2025, which host Highlight papers with abstracts on awards_detail rather than /events/Highlights<year>).
 */
export function parseMiniconfAwardsHtml(
  html: string,
  host: string,
  defaultKind: MiniconfKind = 'highlight',
  year?: number,
): MiniconfPaper[] {
  const out: MiniconfPaper[] = [];
  const seenIds = new Set<string>();
  for (const rm of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const row = rm[1];
    const lm = row.match(
      /<a\b[^>]*href="(\/virtual\/(\d{4})\/(?:loc\/[a-z0-9-]+\/)?(?:oral|poster)\/(\d+))"[^>]*>([\s\S]*?)<\/a>/i,
    );
    if (!lm) continue;
    const [, path, hrefYear, id, rawTitle] = lm;
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    const title = decode(stripTags(rawTitle)).replace(/\s+/g, ' ').trim();
    if (!title) continue;
    const rawAbs = row.match(/<details\b[^>]*>\s*<summary[^>]*>\s*Abstract\s*<\/summary>([\s\S]*?)<\/details>/i)?.[1] ?? '';
    const abstract = decode(stripTags(rawAbs)).replace(/\s+/g, ' ').trim();
    const firstCell = decode(stripTags(row.match(/<td\b[^>]*>([\s\S]*?)<\/td>/i)?.[1] ?? '')).toLowerCase();
    const kind: MiniconfKind = /award|best|honorable/.test(firstCell) ? 'award' : /highlight/.test(firstCell) ? 'highlight' : defaultKind;
    out.push({
      id,
      year: year ?? Number(hrefYear),
      title,
      abstract,
      url: `https://${host}${path}`,
      kind,
    });
  }
  return out;
}

/** Backward-compatible wrapper for parsing NeurIPS virtual program HTML pages. */
export function parseNeuripsVirtualHtml(html: string, kind: MiniconfKind = 'oral', trackLabel?: string): NeuripsVirtualPaper[] {
  return parseMiniconfVirtualHtml(html, 'neurips.cc', kind, undefined, trackLabel);
}

/** Deduplicates conference papers by normalized title (within each year), preferring award > oral > highlight/spotlight > poster. */
export function dedupeMiniconfPapers(papers: MiniconfPaper[]): MiniconfPaper[] {
  const byTitle = new Map<string, MiniconfPaper>();
  for (const p of papers) {
    const norm = `${p.year}:${normalizeConfTitle(p.title) || p.id}`;
    const prev = byTitle.get(norm);
    if (!prev) {
      byTitle.set(norm, p);
      continue;
    }
    const rNew = KIND_RANK[p.kind];
    const rPrev = KIND_RANK[prev.kind];
    if (rNew > rPrev || (rNew === rPrev && p.abstract.length > prev.abstract.length)) {
      byTitle.set(norm, p.abstract ? p : { ...p, abstract: prev.abstract });
    } else if (!prev.abstract && p.abstract) {
      byTitle.set(norm, { ...prev, abstract: p.abstract });
    }
  }
  return [...byTitle.values()];
}

/** Stage B attribution for MiniConf papers: Award Candidates/Orals/Highlights/Spotlights are curated; track posters remain a feed signal. */
export function miniconfAttribution(confLabel: string, p: Pick<MiniconfPaper, 'year' | 'kind' | 'url' | 'trackLabel'>): How {
  const kindLabel = CURATED_KIND_LABEL[p.kind];
  if (kindLabel) {
    return { curated: { source: `${confLabel} ${p.year} ${kindLabel}`, url: p.url } };
  }
  return { feed: `${confLabel} ${p.year} ${p.trackLabel ?? 'Datasets & Benchmarks'}` };
}

interface MiniconfConfig {
  host: string;
  label: string;
  seenKey: string;
  /** Event slugs to try for the main Oral listing (defaults to ['oral']). */
  oralSlugs?: string[];
  /** Probe fallback spotlight slugs when the oral navbar links none (e.g. ICLR 2025). Defaults to true. */
  fallbackSpotlights?: boolean;
  /** Also read /virtual/<year>/awards_detail when no Highlights event page is linked (CVPR 2024–2025). */
  awardsDetailHighlights?: boolean;
}

/**
 * Generalized unauthenticated reader for MiniConf virtual proceedings (NeurIPS, ICML, ICLR, CVPR) via the
 * robots.txt-allowed /virtual/<year>/events/* and /virtual/<year>/loc/<loc>/events/* HTML pages
 * (all four hosts disallow /static, /search, and ?page= in robots.txt).
 */
export async function miniconfVirtual(r: Reader, cfg: MiniconfConfig) {
  const years = conferenceYears();
  const raw: MiniconfPaper[] = [];
  const oralSlugs = cfg.oralSlugs ?? ['oral'];

  for (const year of years) {
    if (r.signal.aborted) break;
    let baseOralUrl = '';
    let oralSlugUsed = oralSlugs[0];
    let oralHtml = '';
    let oralCards: MiniconfPaper[] = [];
    for (const slug of oralSlugs) {
      if (r.signal.aborted) break;
      const candidateUrl = `https://${cfg.host}/virtual/${year}/events/${slug}`;
      const html = await r.text(candidateUrl, { timeout: 45_000, tries: 2 }).catch(() => '');
      const cards = parseMiniconfVirtualHtml(html, cfg.host, 'oral', year);
      if (html && cards.length) {
        baseOralUrl = candidateUrl;
        oralSlugUsed = slug;
        oralHtml = html;
        oralCards = cards;
        break;
      }
    }
    if (!oralHtml || !oralCards.length) continue;

    const locSlugs = extractMiniconfLocs(oralHtml, year);
    const { spotlights, highlights, awardCandidates, evalTracks } = extractMiniconfTracks(oralHtml, year);
    // Some years (e.g. ICLR 2025) host /events/spotlight-posters without linking it in the oral page navbar.
    const spotSlugs = spotlights.length ? spotlights : cfg.fallbackSpotlights !== false ? ['spotlight-posters', `spotlights-${year}`] : [];

    const pages: { url: string; kind: MiniconfKind; trackLabel?: string; html?: string }[] = [
      { url: baseOralUrl, kind: 'oral', html: oralHtml },
      ...awardCandidates.map((slug) => ({ url: `https://${cfg.host}/virtual/${year}/events/${slug}`, kind: 'award' as const })),
      ...highlights.map((slug) => ({ url: `https://${cfg.host}/virtual/${year}/events/${slug}`, kind: 'highlight' as const })),
      ...spotSlugs.map((slug) => ({ url: `https://${cfg.host}/virtual/${year}/events/${slug}`, kind: 'spotlight' as const })),
      ...evalTracks.map((t) => ({
        url: `https://${cfg.host}/virtual/${year}/events/${t.slug}`,
        kind: 'poster' as const,
        trackLabel: t.label,
      })),
    ];
    for (const loc of locSlugs) {
      pages.push({ url: `https://${cfg.host}/virtual/${year}/loc/${loc}/events/${oralSlugUsed}`, kind: 'oral' });
      for (const slug of awardCandidates) {
        pages.push({ url: `https://${cfg.host}/virtual/${year}/loc/${loc}/events/${slug}`, kind: 'award' });
      }
      for (const slug of highlights) {
        pages.push({ url: `https://${cfg.host}/virtual/${year}/loc/${loc}/events/${slug}`, kind: 'highlight' });
      }
      for (const slug of spotSlugs) {
        pages.push({ url: `https://${cfg.host}/virtual/${year}/loc/${loc}/events/${slug}`, kind: 'spotlight' });
      }
      for (const t of evalTracks) {
        pages.push({
          url: `https://${cfg.host}/virtual/${year}/loc/${loc}/events/${t.slug}`,
          kind: 'poster',
          trackLabel: t.label,
        });
      }
    }

    const fetchedUrls = new Set<string>();
    for (const page of pages) {
      if (r.signal.aborted) break;
      if (fetchedUrls.has(page.url)) continue;
      fetchedUrls.add(page.url);
      const html = page.html ?? (await r.text(page.url, { timeout: 45_000, tries: 2 }).catch(() => ''));
      if (!html) continue;
      raw.push(...parseMiniconfVirtualHtml(html, cfg.host, page.kind, year, page.trackLabel));
    }

    // CVPR 2024–2025 host Highlight papers with abstracts on /virtual/<year>/awards_detail rather than /events/Highlights<year>.
    if (cfg.awardsDetailHighlights && !highlights.length && !r.signal.aborted && new RegExp(`/virtual/${year}/awards_detail`, 'i').test(oralHtml)) {
      const awardsUrl = `https://${cfg.host}/virtual/${year}/awards_detail`;
      const awardsHtml = await r.text(awardsUrl, { timeout: 45_000, tries: 2 }).catch(() => '');
      if (awardsHtml) raw.push(...parseMiniconfAwardsHtml(awardsHtml, cfg.host, 'highlight', year));
    }
  }

  const all = dedupeMiniconfPapers(raw);
  if (!all.length) {
    r.note(`no ${cfg.label} virtual program found for ${years.join(', ')}`);
    return;
  }

  r.read(all.length);
  const seenId = (p: MiniconfPaper) => `${p.year}:${p.kind}:${p.id}`;
  const ids = all.map(seenId);
  const added = new Set(await r.fresh(cfg.seenKey, ids, async () => []));
  for (const p of all) {
    if (!added.has(seenId(p))) continue;
    const links = extractAbstractLinks(p.abstract);
    const hasArtifact = !!(links.repo || links.site || ARTIFACT_LINK.test(p.abstract));
    const a = stageA(p.title, p.abstract, hasArtifact);
    if (a < 5) continue;
    const name = paperName(p.title, p.abstract);
    r.add(
      {
        key: links.arxiv ?? (key(name) || `${cfg.label.toLowerCase()}-${p.year}-${p.id}`),
        name,
        introduced: name !== p.title,
        title: p.title,
        url: p.url,
        arxiv: links.arxiv,
        repo: links.repo,
        stageA: a,
        general: WIDE_GENERAL.test(`${p.title} ${p.abstract}`),
        niche: NICHE.test(`${p.title} ${p.abstract}`),
      },
      miniconfAttribution(cfg.label, p),
    );
  }
  const prior = (seen[cfg.seenKey] ?? []).filter((id) => /^\d{4}:(?:award|oral|highlight|spotlight|poster):/.test(id));
  r.remember(cfg.seenKey, [...new Set([...prior, ...ids])]);
}

export async function neuripsVirtual(r: Reader) {
  await miniconfVirtual(r, { host: 'neurips.cc', label: 'NeurIPS', seenKey: 'neuripsVirtual' });
}

export async function icmlVirtual(r: Reader) {
  await miniconfVirtual(r, { host: 'icml.cc', label: 'ICML', seenKey: 'icmlVirtual' });
}

export async function iclrVirtual(r: Reader) {
  await miniconfVirtual(r, { host: 'iclr.cc', label: 'ICLR', seenKey: 'iclrVirtual' });
}

export async function cvprVirtual(r: Reader) {
  await miniconfVirtual(r, {
    host: 'cvpr.thecvf.com',
    label: 'CVPR',
    seenKey: 'cvprVirtual',
    oralSlugs: ['Oral', 'oral'],
    fallbackSpotlights: false,
    awardsDetailHighlights: true,
  });
}

export interface AclAnthologyPaper {
  id: string;
  venue: string;
  venueLabel: string;
  year: number;
  volume: string;
  title: string;
  abstract: string;
  url: string;
  award?: string;
}

const ACL_VENUES: { slug: string; label: string }[] = [
  { slug: 'acl', label: 'ACL' },
  { slug: 'emnlp', label: 'EMNLP' },
  { slug: 'naacl', label: 'NAACL' },
  { slug: 'eacl', label: 'EACL' },
];
const ACL_MAIN_VOLUME = /^(?:main|long|short|demos?|industry)$/i;

const xmlText = (s: string) =>
  decode(s.replace(/<par\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();

/** Parses main proceedings papers (and awards) from official ACL Anthology XML files. */
export function parseAclAnthologyXml(xml: string, venueSlug: string, year: number): AclAnthologyPaper[] {
  const venueLabel = ACL_VENUES.find((v) => v.slug === venueSlug)?.label ?? venueSlug.toUpperCase();
  const out: AclAnthologyPaper[] = [];
  const seenIds = new Set<string>();

  for (const vm of xml.matchAll(/<volume\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/volume>/gi)) {
    const [, volId, volBody] = vm;
    if (!ACL_MAIN_VOLUME.test(volId)) continue;
    for (const pm of volBody.matchAll(/<paper\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/paper>/gi)) {
      const [, paperId, paperBody] = pm;
      const rawTitle = paperBody.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '';
      const title = xmlText(rawTitle);
      if (!title) continue;
      const id = `${year}.${venueSlug}-${volId}.${paperId}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      const rawAbs = paperBody.match(/<abstract>([\s\S]*?)<\/abstract>/i)?.[1] ?? '';
      const abstract = xmlText(rawAbs);
      const rawAward =
        paperBody.match(/<award\b[^>]*name="([^"]+)"/i)?.[1] ??
        paperBody.match(/<award\b[^>]*>([\s\S]*?)<\/award>/i)?.[1];
      const award = rawAward ? xmlText(rawAward) : undefined;
      out.push({
        id,
        venue: venueSlug,
        venueLabel,
        year,
        volume: volId,
        title,
        abstract,
        url: `https://aclanthology.org/${id}/`,
        ...(award ? { award } : {}),
      });
    }
  }
  return out;
}

/** Stage B attribution for ACL Anthology: award papers are curated; regular main proceedings papers are a feed signal. */
export function aclAttribution(p: Pick<AclAnthologyPaper, 'venueLabel' | 'year' | 'url' | 'award'>): How {
  if (p.award) return { curated: { source: `${p.venueLabel} ${p.year} ${p.award}`, url: p.url } };
  return { feed: `${p.venueLabel} ${p.year}` };
}

/**
 * Unauthenticated reader for ACL, EMNLP, NAACL, and EACL main proceedings via the official ACL Anthology
 * GitHub XML metadata repository (documented at https://aclanthology.org/faq/api/).
 */
export async function aclAnthology(r: Reader) {
  const years = conferenceYears();
  const all: AclAnthologyPaper[] = [];

  for (const year of years) {
    for (const venue of ACL_VENUES) {
      if (r.signal.aborted) break;
      const url = `https://raw.githubusercontent.com/acl-org/acl-anthology/master/data/xml/${year}.${venue.slug}.xml`;
      const xml = await r.text(url, { timeout: 45_000, tries: 2 }).catch(() => '');
      if (!xml) continue;
      all.push(...parseAclAnthologyXml(xml, venue.slug, year));
    }
  }

  if (!all.length) {
    r.note(`no ACL Anthology proceedings found for ${years.join(', ')}`);
    return;
  }

  r.read(all.length);
  const seenId = (p: AclAnthologyPaper) => (p.award ? `${p.id}:award` : p.id);
  const ids = all.map(seenId);
  const added = new Set(await r.fresh('aclAnthology', ids, async () => []));
  for (const p of all) {
    if (!added.has(seenId(p))) continue;
    const links = extractAbstractLinks(p.abstract);
    const hasArtifact = !!(links.repo || links.site || ARTIFACT_LINK.test(p.abstract));
    const a = stageA(p.title, p.abstract, hasArtifact);
    if (a < 5) continue;
    const name = paperName(p.title, p.abstract);
    r.add(
      {
        key: links.arxiv ?? (key(name) || p.id),
        name,
        introduced: name !== p.title,
        title: p.title,
        url: p.url,
        arxiv: links.arxiv,
        repo: links.repo,
        stageA: a,
        general: WIDE_GENERAL.test(`${p.title} ${p.abstract}`),
        niche: NICHE.test(`${p.title} ${p.abstract}`),
      },
      aclAttribution(p),
    );
  }
  const prior = seen.aclAnthology ?? [];
  r.remember('aclAnthology', [...new Set([...prior, ...ids])]);
}

/**
 * Accepted papers in the NeurIPS Evaluations and Datasets track. OpenReview's API needs a signed-in
 * account for paper queries (its terms put paper metadata under CC0), so this reader runs only when
 * OPENREVIEW_USERNAME and OPENREVIEW_PASSWORD are set. Decisions arrive in one batch each autumn, so
 * the reader keeps the list of accepted papers and reports the ones it has not seen.
 */
export async function openreview(r: Reader) {
  const id = process.env.OPENREVIEW_USERNAME;
  const password = process.env.OPENREVIEW_PASSWORD;
  if (!id || !password) {
    r.note('skipped: needs an OpenReview account (OPENREVIEW_USERNAME, OPENREVIEW_PASSWORD)');
    return;
  }
  const API = 'https://api2.openreview.net';
  const { token } = await r.json<{ token: string }>(`${API}/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, password }), tries: 1 });
  const auth = { authorization: `Bearer ${token}` };
  // the track's name changes over the years (Datasets and Benchmarks, then Evaluations and Datasets)
  const year = Number(TODAY.slice(0, 4));
  type G = { groups: { id: string }[] };
  const groups = await r.json<G>(`${API}/groups?parent=NeurIPS.cc/${year}`, { headers: auth });
  const tracks = groups.groups.map((g) => g.id).filter((g) => /\/(Evaluations|Datasets)[\w]*Track$/i.test(g));
  type N = { id: string; pdate?: number; cdate?: number; content: Record<string, { value?: unknown }> };
  const notes: N[] = [];
  for (const venue of tracks)
    for (let offset = 0; offset < 5000; offset += 1000) {
      const page = await r.json<{ notes: N[] }>(`${API}/notes?content.venueid=${encodeURIComponent(venue)}&limit=1000&offset=${offset}`, { headers: auth, timeout: 60_000 });
      notes.push(...page.notes);
      if (page.notes.length < 1000) break;
    }
  r.read(notes.length);
  const ids = notes.map((n) => n.id);
  const fresh = new Set(await r.fresh('openreview', ids, async () => notes.filter((n) => isoDate(new Date(n.pdate ?? n.cdate ?? 0).toISOString()) < FROM).map((n) => n.id)));
  for (const n of notes) {
    if (!fresh.has(n.id)) continue;
    const title = String(n.content.title?.value ?? '');
    const abs = String(n.content.abstract?.value ?? '');
    const a = stageA(title, abs, /github\.com|huggingface\.co/.test(abs));
    if (!title || a < 5) continue;
    const repo = githubRepo((abs.match(/https?:\/\/github\.com\/[\w.-]+\/[\w.-]+/) ?? [])[0]?.replace(/[.)]+$/, '') ?? '');
    r.add(
      { key: key(paperName(title, abs)) || n.id, name: paperName(title, abs), introduced: paperName(title, abs) !== title, title, url: `https://openreview.net/forum?id=${n.id}`, repo, stageA: a, general: GENERAL.test(`${title} ${abs}`), niche: NICHE.test(`${title} ${abs}`) },
      { feed: 'NeurIPS Evaluations and Datasets track' },
    );
  }
  r.remember('openreview', ids);
}

// alphaXiv public v3 feed (robots.txt allows /): surfaces trending, upvoted, and discussed arXiv papers with
// community votes, author organizations, and linked GitHub repositories.
export interface AlphaxivPaper {
  universal_paper_id?: string;
  title?: string;
  abstract?: string;
  first_publication_date?: string;
  publication_date?: string;
  github_url?: string | null;
  github_stars?: number | null;
  organization_info?: { name?: string }[] | null;
  metrics?: { public_total_votes?: number; total_votes?: number } | null;
  withdrawn?: boolean;
}
export function parseAlphaxivFeed(papers: AlphaxivPaper[]): {
  arxiv: string;
  title: string;
  abstract: string;
  date: string;
  votes: number;
  repo?: string;
  stars?: number;
  org?: string;
}[] {
  const out: { arxiv: string; title: string; abstract: string; date: string; votes: number; repo?: string; stars?: number; org?: string }[] = [];
  const seenIds = new Set<string>();
  for (const p of papers) {
    // An alphaXiv slug is not an arXiv identifier. Validate before constructing either queue's links.
    const arxiv = p.universal_paper_id?.trim().match(/^(\d{2}(?:0[1-9]|1[0-2])\.\d{4,5}|[a-z-]+(?:\.[a-z]{2})?\/\d{7})(?:v[1-9]\d*)?$/i)?.[1];
    const title = (p.title ?? '').replace(/\s+/g, ' ').trim();
    if (!arxiv || !title || p.withdrawn || seenIds.has(arxiv)) continue;
    seenIds.add(arxiv);
    const abstract = (p.abstract ?? '').replace(/\s+/g, ' ').trim();
    const date = (p.first_publication_date ?? p.publication_date ?? '').slice(0, 10);
    const votes = p.metrics?.public_total_votes ?? p.metrics?.total_votes ?? 0;
    const repo = githubRepo(p.github_url ?? '') ?? githubRepo((abstract.match(/https?:\/\/github\.com\/[\w.-]+\/[\w.-]+/) ?? [])[0]?.replace(/[.)]+$/, '') ?? '');
    const org = (p.organization_info ?? []).map((o) => o.name?.trim()).find(Boolean);
    out.push({ arxiv, title, abstract, date, votes, repo, stars: p.github_stars ?? undefined, org });
  }
  return out;
}
export async function alphaxiv(r: Reader) {
  const urls = [
    'https://api.alphaxiv.org/papers/v3/feed?sort=Hot&interval=7+Days&pageNum=0&pageSize=100',
    'https://api.alphaxiv.org/papers/v3/feed?sort=Likes&interval=7+Days&pageNum=0&pageSize=100',
  ];
  const pages = await Promise.all(urls.map((u) => r.json<{ papers?: AlphaxivPaper[] }>(u, { timeout: 30_000 }).catch(() => ({ papers: [] as AlphaxivPaper[] }))));
  const parsed = parseAlphaxivFeed(pages.flatMap((p) => p.papers ?? []));
  r.read(parsed.length);
  for (const p of parsed) {
    noteAudit({ key: `https://arxiv.org/abs/${p.arxiv}`, title: p.title, text: p.abstract, url: `https://arxiv.org/abs/${p.arxiv}`, source: 'alphaXiv', date: p.date });
    const hasLink = !!(p.repo || ARTIFACT_LINK.test(p.abstract));
    const a = hfPaperStageA(p.title, p.abstract, p.votes, hasLink);
    if (a < 5) continue;
    const name = paperName(p.title, p.abstract);
    r.add(
      {
        key: p.arxiv,
        name,
        introduced: name !== p.title,
        title: p.title,
        url: `https://www.alphaxiv.org/abs/${p.arxiv}`,
        arxiv: p.arxiv,
        org: p.org,
        repo: p.repo,
        upvotes: p.votes,
        stars: p.stars,
        stageA: a,
        general: WIDE_GENERAL.test(`${p.title} ${p.abstract}`),
        niche: NICHE.test(`${p.title} ${p.abstract}`),
      },
      { feed: 'alphaXiv' },
    );
  }
}
