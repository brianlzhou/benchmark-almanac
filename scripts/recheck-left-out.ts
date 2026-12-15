// Periodically revisits older left-out entries in data/reviewed.json (`rejected`) to see whether any now clear
// the almanac's inclusion bar: >= 50 OpenAlex citations, >= 100 GitHub stars, >= 30 Hugging Face upvotes,
// a frontier model/system card mention in data/cards.json or data/system-cards.json, or a newly linked repo/board.
//
// Polite rate limiting:
//   - Local check against data/benchmarks.json, data/cards.json, and data/system-cards.json uses zero network calls.
//   - OpenAlex lookups are batched (50 DOIs per call) with polite pacing.
//   - GitHub lookups use batched GraphQL (50 repos per call) when GITHUB_TOKEN/GH_TOKEN is available, falling back
//     to polite REST otherwise and stopping gracefully on rate limits.
//   - Hugging Face lookups use official /api/papers, /api/datasets, and /api/spaces endpoints with polite pacing.
//   - Never scrapes X/Twitter or Artificial Analysis.
//
// usage:
//   node scripts/recheck-left-out.ts [--kinds unused,scores,thin] [--min-age-days 30] [--limit N] [--dry] [--offline] [--out <path>]
import { mkdirSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { ROOT, dataPath, fetchJson, githubHeaders, readJson, today, writeJson } from './lib/util.ts';
import {
  buildGithubGraphqlQuery,
  buildLocalContext,
  buildOpenAlexBatchUrls,
  checkLocal,
  evaluateCandidate,
  extractIds,
  filterEligible,
  parseArgs,
  parseGithubGraphqlResponse,
  parseOpenAlexBatchResponse,
  type BenchmarkRef,
  type CardRef,
  type GithubRepoStats,
  type OpenAlexStats,
  type OpenAlexWorkRow,
  type RecheckCandidate,
  type RejectedEntry,
  type SignalSnapshot,
} from './lib/recheck-left-out.ts';

const USAGE = `Usage: node scripts/recheck-left-out.ts [options]

Options:
  --kinds <list>         Comma-separated left-out kinds (default: unused,scores,thin; or "all")
  --min-age-days <n>     Only check entries left out at least N days ago (default: 30)
  --limit <n>            Maximum number of eligible entries to check
  --dry                  Print results without writing an output file
  --offline              Only run zero-network local catalog and model-card checks
  --out <path>           Output JSON path (default: private/recheck-candidates.json)
  --citations <n>        OpenAlex citation threshold (default: 50)
  --stars <n>            GitHub star threshold (default: 100)
  --hf-upvotes <n>       Hugging Face upvote/like threshold (default: 30)
  -h, --help             Show this help message`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const UA = 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)';

async function fetchOpenAlexBatch(dois: string[]): Promise<Map<string, OpenAlexStats>> {
  const out = new Map<string, OpenAlexStats>();
  const urls = buildOpenAlexBatchUrls(dois, 50);
  for (let i = 0; i < urls.length; i++) {
    if (i > 0) await sleep(250);
    try {
      const resp = await fetchJson<{ results?: OpenAlexWorkRow[] }>(urls[i], { headers: { 'user-agent': UA } });
      for (const [doi, stats] of parseOpenAlexBatchResponse(resp.results ?? [])) out.set(doi, stats);
    } catch (e) {
      console.error(`  OpenAlex batch ${i + 1}/${urls.length} failed: ${(e as Error).message}`);
    }
  }
  return out;
}

async function fetchGithubBatch(repos: string[]): Promise<Map<string, GithubRepoStats>> {
  const unique = [...new Set(repos.map((r) => r.trim()).filter(Boolean))];
  const out = new Map<string, GithubRepoStats>();
  if (!unique.length) return out;

  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) {
    for (let i = 0; i < unique.length; i += 50) {
      if (i > 0) await sleep(300);
      const chunk = unique.slice(i, i + 50);
      const { query, aliasToRepo } = buildGithubGraphqlQuery(chunk);
      try {
        const res = await fetch('https://api.github.com/graphql', {
          method: 'POST',
          headers: { ...githubHeaders(), 'content-type': 'application/json', 'user-agent': UA },
          body: JSON.stringify({ query }),
          signal: AbortSignal.timeout(30_000),
        });
        if (!res.ok) {
          console.error(`  GitHub GraphQL batch failed: HTTP ${res.status}`);
          if (res.status === 403 || res.status === 429) break;
          continue;
        }
        const payload = (await res.json()) as Parameters<typeof parseGithubGraphqlResponse>[1];
        for (const [slug, stats] of parseGithubGraphqlResponse(aliasToRepo, payload)) out.set(slug, stats);
      } catch (e) {
        console.error(`  GitHub GraphQL batch error: ${(e as Error).message}`);
      }
    }
    return out;
  }

  // Unauthenticated fallback: polite REST with rate-limit guard (60 req/hr limit).
  for (let i = 0; i < unique.length; i++) {
    if (i > 0) await sleep(300);
    const slug = unique[i];
    try {
      const res = await fetch(`https://api.github.com/repos/${slug}`, {
        headers: { ...githubHeaders(), 'user-agent': UA },
        signal: AbortSignal.timeout(15_000),
      });
      if (res.status === 403 || res.status === 429) {
        console.error(`  GitHub REST rate-limited after ${i} repos (set GITHUB_TOKEN for batched GraphQL).`);
        break;
      }
      if (!res.ok) continue;
      const row = (await res.json()) as { stargazers_count?: number; archived?: boolean; homepage?: string | null };
      if (typeof row.stargazers_count === 'number') {
        out.set(slug.toLowerCase(), {
          stars: row.stargazers_count,
          archived: Boolean(row.archived),
          homepageUrl: typeof row.homepage === 'string' && /^https?:\/\//.test(row.homepage) ? row.homepage : null,
        });
      }
    } catch {
      // ignore transient single-repo failure
    }
  }
  return out;
}

interface HfSignal {
  upvotes: number | null;
  kind: 'paper' | 'dataset' | 'space';
  githubRepo: string | null;
  projectPage: string | null;
}

async function fetchHuggingFaceOne(kind: 'paper' | 'dataset' | 'space', id: string): Promise<HfSignal | null> {
  const endpoint =
    kind === 'paper'
      ? `https://huggingface.co/api/papers/${encodeURIComponent(id)}`
      : kind === 'dataset'
        ? `https://huggingface.co/api/datasets/${id}`
        : `https://huggingface.co/api/spaces/${id}`;
  try {
    const res = await fetch(endpoint, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    const j = (await res.json()) as {
      upvotes?: number;
      likes?: number;
      githubRepo?: string;
      projectPage?: string;
      paper?: { upvotes?: number; githubRepo?: string; projectPage?: string };
    };
    const upvotes =
      typeof j.upvotes === 'number'
        ? j.upvotes
        : typeof j.likes === 'number'
          ? j.likes
          : typeof j.paper?.upvotes === 'number'
            ? j.paper.upvotes
            : null;
    const ghRaw = j.githubRepo ?? j.paper?.githubRepo ?? null;
    const ghMatch = ghRaw?.match(/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?(?:[/#?]|$)/i)?.[1] ?? null;
    const projectPage = j.projectPage ?? j.paper?.projectPage ?? null;
    return {
      upvotes,
      kind,
      githubRepo: ghMatch,
      projectPage: typeof projectPage === 'string' && /^https?:\/\//.test(projectPage) ? projectPage : null,
    };
  } catch {
    return null;
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return;
  }

  const runDate = today();
  const reviewed = readJson<{ rejected: RejectedEntry[] }>(dataPath('reviewed.json'));
  const kindsMap = readJson<{ kinds: Record<string, string> }>(dataPath('left-out-kinds.json')).kinds;
  const benchmarks = readJson<BenchmarkRef[]>(dataPath('benchmarks.json'));
  const cards = readJson<CardRef[]>(dataPath('cards.json'));
  const systemCards = readJson<CardRef[]>(dataPath('system-cards.json'));

  const ctx = buildLocalContext(benchmarks, cards, systemCards);
  const eligible = filterEligible(reviewed.rejected, kindsMap, {
    kinds: opts.kinds,
    minAgeDays: opts.minAgeDays,
    today: runDate,
    limit: opts.limit,
  });

  console.log(
    `Rechecking ${eligible.length} left-out entries (kinds=${[...opts.kinds].join(',')}, minAgeDays=${opts.minAgeDays}, ` +
      `offline=${opts.offline}, dry=${opts.dry})`,
  );

  const prepped = eligible.map(({ entry, kind }) => {
    const ids = extractIds(entry.url, entry.reason, entry.name);
    const local = checkLocal(entry, ids, ctx);
    return { entry, kind, ids, local };
  });

  let openAlexMap = new Map<string, OpenAlexStats>();
  let githubMap = new Map<string, GithubRepoStats>();
  const hfMap = new Map<string, HfSignal>();

  if (!opts.offline) {
    const needNetwork = prepped.filter((p) => !p.local.alreadyCatalogedAs && !p.ids.blockedHost && !p.ids.grouped);

    // 1. Hugging Face papers/datasets/spaces (run before GitHub so newly linked repos on HF Papers can be star-checked too)
    for (let i = 0; i < needNetwork.length; i++) {
      const p = needNetwork[i];
      const target: ['paper' | 'dataset' | 'space', string] | null = p.ids.hfPaper
        ? ['paper', p.ids.hfPaper]
        : p.ids.hfDataset
          ? ['dataset', p.ids.hfDataset]
          : p.ids.hfSpace
            ? ['space', p.ids.hfSpace]
            : null;
      if (!target) continue;
      const cacheKey = `${target[0]}:${target[1].toLowerCase()}`;
      if (hfMap.has(cacheKey)) continue;
      if (hfMap.size > 0) await sleep(200);
      const sig = await fetchHuggingFaceOne(target[0], target[1]);
      if (sig) hfMap.set(cacheKey, sig);
    }

    // 2. OpenAlex batched DOI lookups (covers arXiv, ACL Anthology and direct DOIs)
    const dois = needNetwork.map((p) => p.ids.openalexDoi).filter((d): d is string => Boolean(d));
    if (dois.length) openAlexMap = await fetchOpenAlexBatch(dois);

    // 3. GitHub batched GraphQL (or polite REST fallback), including any repos newly discovered via HF Papers
    const repos: string[] = [];
    for (const p of needNetwork) {
      if (p.ids.githubRepo) repos.push(p.ids.githubRepo);
      if (p.ids.hfPaper) {
        const hf = hfMap.get(`paper:${p.ids.hfPaper.toLowerCase()}`);
        if (hf?.githubRepo) repos.push(hf.githubRepo);
      }
    }
    if (repos.length) githubMap = await fetchGithubBatch(repos);
  }

  const results: RecheckCandidate[] = prepped.map(({ entry, kind, ids, local }) => {
    const oa = ids.openalexDoi ? openAlexMap.get(ids.openalexDoi) : undefined;
    const hfTargetKey = ids.hfPaper
      ? `paper:${ids.hfPaper.toLowerCase()}`
      : ids.hfDataset
        ? `dataset:${ids.hfDataset.toLowerCase()}`
        : ids.hfSpace
          ? `space:${ids.hfSpace.toLowerCase()}`
          : null;
    const hf = hfTargetKey ? hfMap.get(hfTargetKey) : undefined;

    const repoSlug = ids.githubRepo ?? hf?.githubRepo ?? null;
    const gh = repoSlug ? githubMap.get(repoSlug.toLowerCase()) : undefined;

    // Flag a newly linked project/leaderboard URL discovered on GitHub or HF Papers when the entry was left out for "scores"
    let newLink: string | null = null;
    if (kind === 'scores') {
      if (gh?.homepageUrl && gh.homepageUrl !== entry.url) newLink = gh.homepageUrl;
      else if (hf?.projectPage && hf.projectPage !== entry.url) newLink = hf.projectPage;
    }

    const signals: SignalSnapshot = {
      openalexCitations: oa?.citations ?? null,
      openalexWorkId: oa?.workId ?? null,
      openalexVenue: oa?.venue ?? null,
      githubStars: gh?.stars ?? null,
      githubArchived: gh?.archived ?? null,
      githubRepo: repoSlug,
      hfUpvotes: hf?.upvotes ?? null,
      hfKind: hf?.kind ?? null,
      hfLinkedRepo: hf?.githubRepo ?? null,
      cardHits: local.cardHits,
      alreadyCatalogedAs: local.alreadyCatalogedAs,
      sharedPaperWith: local.sharedPaperWith,
      newLink,
    };

    return evaluateCandidate(entry, kind, ids, signals, opts.thresholds);
  });

  const graduates = results.filter((r) => r.verdict === 'graduate-candidate');
  const already = results.filter((r) => r.verdict === 'already-cataloged');
  const below = results.filter((r) => r.verdict === 'still-below-bar');
  const unverifiable = results.filter((r) => r.verdict === 'unverifiable');

  console.log(
    `\nSummary: ${results.length} checked | ${graduates.length} graduate candidates | ${already.length} already cataloged | ` +
      `${below.length} still below bar | ${unverifiable.length} unverifiable`,
  );

  if (graduates.length) {
    console.log('\nGraduate candidates:');
    for (const g of graduates) {
      const shared = g.signals.sharedPaperWith ? ` [shared paper with ${g.signals.sharedPaperWith}]` : '';
      console.log(`  * [${g.kind} ${g.date}] ${g.name} -> ${g.clearedBars.join(', ')}${shared}  ${g.url ?? ''}`);
    }
  }
  if (already.length) {
    console.log('\nAlready in benchmarks.json (clean up from reviewed.json):');
    for (const a of already) {
      console.log(`  = [${a.kind} ${a.date}] ${a.name} -> ${a.signals.alreadyCatalogedAs}`);
    }
  }

  const report = {
    checkedAt: runDate,
    options: {
      kinds: [...opts.kinds],
      minAgeDays: opts.minAgeDays,
      limit: opts.limit ?? null,
      offline: opts.offline,
      thresholds: opts.thresholds,
    },
    counts: {
      checked: results.length,
      graduateCandidates: graduates.length,
      alreadyCataloged: already.length,
      stillBelowBar: below.length,
      unverifiable: unverifiable.length,
    },
    graduateCandidates: graduates,
    alreadyCataloged: already,
    results,
  };

  if (opts.dry) {
    console.log('\n(dry run: nothing written)');
  } else {
    const outPath = isAbsolute(opts.out) ? opts.out : join(ROOT, opts.out);
    mkdirSync(dirname(outPath), { recursive: true });
    writeJson(outPath, report);
    console.log(`\nWrote ${outPath}`);
  }
}

await main();
