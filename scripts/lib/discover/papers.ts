// Paper feeds: Hugging Face Daily Papers, the arXiv API, NeurIPS Virtual Orals/Spotlights, and the NeurIPS
// Evaluations and Datasets track on OpenReview.
import { noteAudit } from './audits.ts';
import { key, daysAgo } from '../util.ts';
import { DAYS, FROM, TODAY, GENERAL, NICHE, SWEEP, stageA, paperName, isoDate, arxivId, githubRepo, type Reader } from './core.ts';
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
    const a = stageA(title, abs, /github\.com|huggingface\.co\/datasets/.test(e));
    if (a < 5) continue;
    const repo = githubRepo((abs.match(/https?:\/\/github\.com\/[\w.-]+\/[\w.-]+/) ?? [])[0]?.replace(/[.)]+$/, '') ?? '');
    const name = paperName(title, abs);
    r.add(
      { key: id, name, introduced: name !== title, title, url: `https://arxiv.org/abs/${id}`, arxiv: id, repo, stageA: a, general: WIDE_GENERAL.test(`${title} ${abs}`), niche: NICHE.test(`${title} ${abs}`) },
      { feed: 'arxiv' },
    );
  }
}

export interface NeuripsVirtualPaper {
  id: string;
  title: string;
  abstract: string;
  url: string;
  kind: 'oral' | 'spotlight';
}

/** Parses Oral and Spotlight paper cards from neurips.cc/virtual/<year>/events/* HTML pages (allowed by robots.txt). */
export function parseNeuripsVirtualHtml(html: string, kind: 'oral' | 'spotlight' = 'oral'): NeuripsVirtualPaper[] {
  const abstracts = new Map<string, string>();
  for (const m of html.matchAll(/<div\b[^>]*class="abstract-text"[^>]*id="abstract-(\d+)"[^>]*>([\s\S]*?)<\/div>/gi)) {
    abstracts.set(m[1], decode(stripTags(m[2])).replace(/\s+/g, ' ').trim());
  }
  const out: NeuripsVirtualPaper[] = [];
  const seenIds = new Set<string>();
  for (const m of html.matchAll(/<h3\b[^>]*class="event-title"[^>]*>\s*<a\b[^>]*href="(\/virtual\/\d{4}\/[^"]+\/(\d+))"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const [, path, id, rawTitle] = m;
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    const title = decode(stripTags(rawTitle)).replace(/\s+/g, ' ').trim();
    if (!title) continue;
    out.push({ id, title, abstract: abstracts.get(id) ?? '', url: `https://neurips.cc${path}`, kind });
  }
  return out;
}

/**
 * Unauthenticated reader for NeurIPS Oral and Spotlight papers via the robots.txt-allowed /virtual/<year>/events/*
 * HTML pages (neurips.cc/robots.txt disallows /static, so this avoids /static/virtual/data/*).
 */
export async function neuripsVirtual(r: Reader) {
  const curYear = Number(TODAY.slice(0, 4));
  let year = curYear;
  let oralHtml = '';
  for (const y of [curYear, curYear - 1]) {
    const html = await r.text(`https://neurips.cc/virtual/${y}/events/oral`, { timeout: 45_000, tries: 1 }).catch(() => '');
    if (parseNeuripsVirtualHtml(html, 'oral').length > 0) {
      year = y;
      oralHtml = html;
      break;
    }
  }
  if (!oralHtml) {
    r.note(`no NeurIPS virtual program found for ${curYear} or ${curYear - 1}`);
    return;
  }

  const locSlugs = new Set<string>();
  for (const m of oralHtml.matchAll(new RegExp(`/virtual/${year}/loc/([a-z0-9-]+)/events/oral`, 'gi'))) locSlugs.add(m[1].toLowerCase());
  const spotSlug =
    oralHtml.match(new RegExp(`/virtual/${year}/(?:loc/[a-z0-9-]+/)?events/(spotlights?[-a-z0-9]*)`, 'i'))?.[1] ?? `spotlights-${year}`;

  const pages: { url: string; kind: 'oral' | 'spotlight'; html?: string }[] = [
    { url: `https://neurips.cc/virtual/${year}/events/oral`, kind: 'oral', html: oralHtml },
    { url: `https://neurips.cc/virtual/${year}/events/${spotSlug}`, kind: 'spotlight' },
  ];
  for (const loc of locSlugs) {
    pages.push({ url: `https://neurips.cc/virtual/${year}/loc/${loc}/events/oral`, kind: 'oral' });
    pages.push({ url: `https://neurips.cc/virtual/${year}/loc/${loc}/events/${spotSlug}`, kind: 'spotlight' });
  }

  const byId = new Map<string, NeuripsVirtualPaper>();
  const fetchedUrls = new Set<string>();
  for (const p of pages) {
    if (fetchedUrls.has(p.url)) continue;
    fetchedUrls.add(p.url);
    const html = p.html ?? (await r.text(p.url, { timeout: 45_000, tries: 1 }).catch(() => ''));
    if (!html) continue;
    for (const paper of parseNeuripsVirtualHtml(html, p.kind)) {
      if (!byId.has(paper.id)) byId.set(paper.id, paper);
    }
  }

  const all = [...byId.values()];
  r.read(all.length);
  const ids = all.map((p) => `${year}:${p.id}`);
  const added = new Set(await r.fresh('neuripsVirtual', ids, async () => []));
  for (const p of all) {
    if (!added.has(`${year}:${p.id}`)) continue;
    const hasArtifact = ARTIFACT_LINK.test(p.abstract);
    const a = stageA(p.title, p.abstract, hasArtifact);
    if (a < 5) continue;
    const name = paperName(p.title, p.abstract);
    const repo = githubRepo((p.abstract.match(/https?:\/\/github\.com\/[\w.-]+\/[\w.-]+/) ?? [])[0]?.replace(/[.)]+$/, '') ?? '');
    const ax = arxivId(p.abstract);
    r.add(
      {
        key: ax ?? (key(name) || `neurips-${year}-${p.id}`),
        name,
        introduced: name !== p.title,
        title: p.title,
        url: p.url,
        arxiv: ax,
        repo,
        stageA: a,
        general: WIDE_GENERAL.test(`${p.title} ${p.abstract}`),
        niche: NICHE.test(`${p.title} ${p.abstract}`),
      },
      { feed: `NeurIPS ${year} Virtual` },
    );
  }
  r.remember('neuripsVirtual', ids);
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
