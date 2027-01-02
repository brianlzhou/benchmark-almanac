// Finds new benchmarks and writes data/discovered.json, a review queue.
//
// Every source in data/sources.json with `automated: true` has a reader here (the `id` matches). Each
// reader uses only official feeds and APIs, within the source's terms and robots.txt, and runs under its
// own time limit, so one slow or failing source cannot stop the run. Sources whose terms forbid automated
// reading (Artificial Analysis, Scale's SEAL pages) have no reader, and their `manual` field says why. X is never
// fetched: the `x` reader asks Grok Build, signed in on a maintainer's computer, to search it (scripts/lib/discover/x.ts).
//
// Scoring follows a two-stage rule measured on the week of 2026-10-25:
//   Stage A asks whether an item is a new benchmark at all (precision 0.91 at 5 points or more).
//   Stage B sums evidence across sources. 8 points or more: catalog it. 5 to 7: watch it for 14 days.
// Names already in data/benchmarks.json are skipped.
//
// usage: node scripts/discover.ts [--days 3] [--only <source id[,id...]>] [--dry]
//   --only runs one or more readers, even for sources not yet marked automated. --dry writes nothing and lists the finds.
import { existsSync } from 'node:fs';
import { readJson, writeJson, dataPath, daysAgo, githubHeaders } from './lib/util.ts';
import { FROM, TODAY, knownOnRecheck, byKey, touched, seen, storePath, stageB, makeReader, papersForCatalog, type Candidate, type Reader, type Store, type Tally } from './lib/discover/core.ts';
import { hfDailyPapers, arxiv, openreview, neuripsVirtual, icmlVirtual, iclrVirtual, cvprVirtual, aclAnthology, alphaxiv } from './lib/discover/papers.ts';
import { ainews, zvi, importAi, epochSubstack, interconnects, semianalysis, dwarkesh, primeBlog, aheadOfAi, lastWeekInAi, alphasignal, simonWillison, metrBlog, mlcommons, redwoodResearch, palisadeResearch, lesswrongEvals } from './lib/discover/newsletters.ts';
import { auditPath, auditQueue } from './lib/discover/audits.ts';
import { checkDiscoveryWrite, checkQueue, finiteScore } from './lib/discover/queue.ts';
import { bluesky } from './lib/discover/social.ts';
import { xGrok, X_SECONDS } from './lib/discover/x.ts';
import { epochHub, epochFragment, inspectEvals, evalscope, opencompass, hfOfficial, harbor, harborRegistry, primeHub, everyEvalEver, vlmevalkit, awesomeAiLeaderboard, awesomeCua, benchmarkList, hfBenchmarkResults, hfSpaces, lmEvalHarness, lmmsEval, lighteval, stanfordHelm, olmes, openbench, euroeval, hfCollections, awesomeAiBenchmarks } from './lib/discover/registries.ts';
import { vals, arena, kaggle, fireworksSii, benchmarksBio, snorkelWp, polarisBio, evalAi, codabench } from './lib/discover/leaderboards.ts';
import { githubSearch } from './lib/discover/github-search.ts';
import { labs } from './lib/discover/labs.ts';
import { sites } from './lib/discover/sites.ts';

// source id in data/sources.json -> its reader and time limit
const READERS: Record<string, { run: (r: Reader) => Promise<void>; seconds?: number }> = {
  'latent-space-ainews': { run: ainews },
  zvi: { run: zvi },
  'import-ai': { run: importAi },
  'epoch-substack': { run: epochSubstack },
  interconnects: { run: interconnects },
  semianalysis: { run: semianalysis },
  dwarkesh: { run: dwarkesh },
  'ahead-of-ai': { run: aheadOfAi },
  'last-week-in-ai': { run: lastWeekInAi },
  alphasignal: { run: alphasignal },
  'simon-willison': { run: simonWillison },
  'lesswrong-evals': { run: lesswrongEvals },
  'metr-blog': { run: metrBlog },
  mlcommons: { run: mlcommons },
  'redwood-research': { run: redwoodResearch },
  'palisade-research': { run: palisadeResearch },
  'prime-intellect-blog': { run: primeBlog },
  bluesky: { run: bluesky, seconds: 120 },
  x: { run: xGrok, seconds: X_SECONDS },
  'hf-daily-papers': { run: hfDailyPapers },
  alphaxiv: { run: alphaxiv },
  arxiv: { run: arxiv, seconds: 240 },
  'neurips-virtual': { run: neuripsVirtual, seconds: 180 },
  'icml-virtual': { run: icmlVirtual, seconds: 120 },
  'iclr-virtual': { run: iclrVirtual, seconds: 120 },
  'cvpr-virtual': { run: cvprVirtual, seconds: 120 },
  'acl-anthology': { run: aclAnthology, seconds: 120 },
  'openreview-eval-track': { run: openreview, seconds: 120 },
  'epoch-hub': { run: epochHub, seconds: 150 },
  'inspect-evals': { run: inspectEvals },
  'lm-evaluation-harness': { run: lmEvalHarness },
  'lmms-eval': { run: lmmsEval },
  lighteval: { run: lighteval },
  'stanford-helm': { run: stanfordHelm },
  olmes: { run: olmes },
  openbench: { run: openbench },
  euroeval: { run: euroeval },
  'hf-collections': { run: hfCollections },
  'awesome-ai-benchmarks': { run: awesomeAiBenchmarks },
  evalscope: { run: evalscope },
  opencompass: { run: opencompass },
  'harbor-hub': { run: harbor },
  'harbor-registry': { run: harborRegistry },
  'prime-hub': { run: primeHub },
  'every-eval-ever': { run: everyEvalEver },
  'hf-official-benchmarks': { run: hfOfficial },
  'hf-benchmark-results': { run: hfBenchmarkResults, seconds: 180 },
  'hf-spaces': { run: hfSpaces },
  vlmevalkit: { run: vlmevalkit },
  vals: { run: vals },
  'fireworks-sii': { run: fireworksSii },
  'benchmarks-bio': { run: benchmarksBio },
  'snorkel-wp': { run: snorkelWp },
  'polaris-bio': { run: polarisBio },
  evalai: { run: evalAi },
  codabench: { run: codabench },
  lmarena: { run: arena },
  'kaggle-benchmarks': { run: kaggle, seconds: 120 },
  'lab-cards': { run: labs, seconds: 150 },
  'awesome-ai-leaderboard': { run: awesomeAiLeaderboard },
  'awesome-cua': { run: awesomeCua },
  benchmarklist: { run: benchmarkList },
  'github-search': { run: githubSearch, seconds: 180 },
  'catalog-sites': { run: sites, seconds: Number(process.env.SITES_SECONDS ?? 240) },
};
const DEFAULT_SECONDS = 90;

const log = (...a: unknown[]) => console.log(...a);
const arg = (f: string) => (process.argv.includes(f) ? (process.argv[process.argv.indexOf(f) + 1] ?? '') : undefined);
const ONLY = arg('--only')
  ?.split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const DRY = process.argv.includes('--dry') || process.argv.includes('--dry-run');
const sources = readJson<{ id: string; name: string; automated: boolean }[]>(dataPath('sources.json'));
const missing = sources.filter((s) => s.automated && !READERS[s.id]).map((s) => s.id);
if (missing.length) log(`  No reader for automated sources: ${missing.join(', ')}`);
for (const id of ONLY ?? []) if (!READERS[id]) throw new Error(`no reader for "${id}". Readers: ${Object.keys(READERS).join(', ')}`);
const toRun = sources.filter((s) => (ONLY?.length ? ONLY.includes(s.id) : s.automated && READERS[s.id]));

interface Result {
  id: string;
  name: string;
  status: string;
  seconds: number | null;
  tally: Tally;
}

async function runReader(id: string, name: string): Promise<Result> {
  const spec = READERS[id];
  const ctrl = new AbortController();
  const r = makeReader(id, ctrl.signal);
  const limit = (spec.seconds ?? DEFAULT_SECONDS) * 1000;
  const t0 = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let status = 'ok';
  try {
    await Promise.race([
      spec.run(r),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          ctrl.abort();
          reject(new Error(`timed out after ${limit / 1000} s`));
        }, limit);
      }),
    ]);
  } catch (e) {
    status = `failed: ${e instanceof Error ? e.message : String(e)}`.slice(0, 160);
  } finally {
    clearTimeout(timer);
    r.close(status === 'ok');
  }
  return { id, name, status, seconds: (Date.now() - t0) / 1000, tally: r.tally };
}

/** Stars for finds with a GitHub repo, within a time budget so a long queue cannot stretch the run. */
async function githubStars(cands: Candidate[], budgetMs = 60_000) {
  if (!process.env.GITHUB_TOKEN && !process.env.GH_TOKEN) return;
  const reader = makeReader('github-stars', AbortSignal.timeout(budgetMs));
  for (const c of cands) {
    if (reader.signal.aborted) break;
    const m = c.repo?.match(/github\.com\/([\w.-]+\/[\w.-]+)/);
    if (!m) continue;
    try {
      const j = await reader.json<{ stargazers_count?: number }>(`https://api.github.com/repos/${m[1].replace(/\.git$/, '')}`,
        { headers: githubHeaders(), timeout: 15_000, tries: 1 });
      if (j.stargazers_count !== undefined) c.stars = j.stargazers_count;
    } catch {
      // Stars are optional. Keep the candidate even when this repository is missing.
    }
  }
  reader.close(true);
}

// ---- run -------------------------------------------------------------------------------------------
if (!DRY && !ONLY?.length) {
  if (existsSync(storePath)) checkQueue('benchmarks', readJson(storePath), TODAY, true);
  if (existsSync(auditPath)) checkQueue('audits', readJson(auditPath), TODAY, true);
}
const started = Date.now();
log(`Discovering benchmarks from ${FROM} to ${TODAY}${DRY ? ' (dry run: nothing is written)' : ''}`);
const before = new Map([...byKey.values()].map((c) => [c, JSON.stringify(c)]));
const settled = await Promise.allSettled(toRun.map((s) => runReader(s.id, s.name)));
const results: Result[] = settled.map((s, i) => {
  if (s.status === 'fulfilled') return s.value;
  const { id, name } = toRun[i];
  // A reader can reject outside its normal error handler. Keep arbitrary payloads out of the job log.
  return { id, name, status: `failed: reader ${id} rejected`, seconds: null,
    tally: { read: 0, candidates: 0, known: 0, notes: [] } };
});

const all = [...byKey.values()];
if (!DRY) await githubStars(all.filter((c) => c.last === TODAY && !c.stars));
const items = all
  .filter((c) => !epochFragment(c))
  .map((c) => {
    c.score = finiteScore('benchmarks', stageB(c));
    c.decision = c.score >= 8 ? 'catalog' : 'watch';
    return c;
  })
  // watch items leave after 14 quiet days, catalog items after 60 or once they join the registry
  .filter((c) => c.score >= 5 && !knownOnRecheck(c) && c.last >= daysAgo(c.decision === 'catalog' ? 60 : 14))
  .sort((a, b) => Number(b.decision === 'catalog') - Number(a.decision === 'catalog') || b.score - a.score || b.last.localeCompare(a.last));

const papers = papersForCatalog();
if (papers.length) log(`\n${papers.length} papers for benchmarks the almanac catalogs without one:\n${papers.map((p) => `  ${p.benchmark}: ${p.title.slice(0, 80)} ${p.url}`).join('\n')}`);
const out: Store = { updated: TODAY, items, seen, ...(papers.length ? { papers } : {}) };
if (DRY) {
  // every find a reader made in this run, including ones the queue already held unchanged
  const found = items.filter((c) => touched.has(c));
  for (const c of found)
    log(`  ${c.decision === 'catalog' ? '*' : ' '} ${String(c.score).padStart(2)}  ${c.name}  [${[...c.curated.map((s) => s.source), ...c.registries.map((s) => s.source), ...c.feeds].join(', ')}]  ${c.url}${before.get(c) === JSON.stringify(c) ? '  (unchanged)' : ''}`);
  log(`\n${found.length} finds in this run, ${found.filter((c) => c.decision === 'catalog').length} of them to catalog.`);
}

// one line per source: items read, finds that are new to the almanac, and finds already cataloged
const pad = (s: string | number, n: number) => String(s).padEnd(n);
const padL = (s: string | number, n: number) => String(s).padStart(n);
log(`\n${pad('Source', 42)}${padL('Read', 6)}${padL('Finds', 7)}${padL('Known', 7)}${padL('Secs', 7)}  Status`);
for (const r of results.sort((a, b) => b.tally.candidates - a.tally.candidates || a.name.localeCompare(b.name))) {
  const notes = r.tally.notes.length ? ` (${[...new Set(r.tally.notes)].join('; ')})` : '';
  log(`${pad(r.name.slice(0, 40), 42)}${padL(r.tally.read, 6)}${padL(r.tally.candidates, 7)}${padL(r.tally.known, 7)}${padL(r.seconds?.toFixed(1) ?? '-', 7)}  ${r.status}${notes}`);
}
// possible audits of cataloged benchmarks, which the readers noted along the way (scripts/lib/discover/audits.ts)
const { queue, audits } = auditQueue();
if (!DRY) {
  const successful = results.filter((r) => r.status === 'ok').length;
  checkDiscoveryWrite(TODAY, !!ONLY?.length, successful, ['benchmarks', out], ['audits', queue]);
  writeJson(storePath, out);
  writeJson(auditPath, queue);
}
if (audits.length) {
  log(`\n${DRY ? 'Would queue' : 'Queued'} ${audits.length} possible audits:`);
  for (const a of audits) log(`  ${String(a.score).padStart(2)}  ${a.title.slice(0, 90)}  [${a.source}; ${a.benchmarks.slice(0, 4).join(', ')}; ${a.problems.join(', ')}]  ${a.url}`);
}
const cat = items.filter((c) => c.decision === 'catalog').length;
const failed = results.filter((r) => r.status !== 'ok').length;
log(
  `\n${DRY ? 'Would write' : 'Wrote'} ${items.length} candidates (${cat} to catalog, ${items.length - cat} on the watch list) in ${((Date.now() - started) / 1000).toFixed(0)} s.` +
    (failed ? ` ${failed} source${failed === 1 ? '' : 's'} failed and kept their last lists.` : ''),
);
