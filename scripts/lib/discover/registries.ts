// Registries and hubs: lists where a new entry is a benchmark someone has packaged or chosen to run.
import { spaceName } from '../../../src/lib/hf-spaces.ts';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { key, githubHeaders, readJson, dataPath, daysAgo, parseCsv } from '../util.ts';
import { projectLink } from './project-link.ts';
import { parseSitemap } from './sites.ts';
import { FROM, GENERAL, NICHE, KNOWN_ORGS, seen, knownId, names, hubStageA, humanize, arxivId, githubRepo, isoDate, type Candidate, type Reader } from './core.ts';

export function epochNames(csv: string): string[] {
  const rows = parseCsv(csv.replace(/^\uFEFF/, ''));
  if (!rows.length || rows.some(row => !row.benchmark?.trim())) throw new Error('Missing Epoch benchmark names');
  return [...new Set(rows.map(row => row.benchmark.trim()))];
}

// Early reads split quoted names at the first comma. Retire a fragment only after a
// successful read identified its full name, and only if no other source contributed.
export function epochFragment(c: Candidate, current = seen.epoch): boolean {
  const hub = 'https://epoch.ai/benchmarks';
  return c.name.startsWith('"') && c.title === c.name && c.url === hub && c.key === key(c.name)
    && !c.feeds.length && !c.curated.length && !c.repo && !c.site && !c.arxiv && !c.dataset
    && c.registries.length === 1 && c.registries[0].source === 'Epoch AI' && c.registries[0].url === hub
    && !!current?.some(name => name.startsWith(c.name.slice(1) + ','));
}

export async function epochHub(r: Reader) {
  const zipBytes = await r.bytes('https://epoch.ai/data/benchmark_data.zip', { timeout: 100_000 });
  const dir = mkdtempSync(join(tmpdir(), 'epoch-'));
  const zip = join(dir, 'b.zip');
  let rows: string[];
  try {
    writeFileSync(zip, zipBytes);
    rows = epochNames(execFileSync('unzip', ['-p', zip, 'benchmark_metadata.csv']).toString());
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  r.read(rows.length);
  for (const name of await r.fresh('epoch', rows))
    r.add({ key: key(name), name, title: name, url: 'https://epoch.ai/benchmarks', stageA: 5, general: true }, { registry: { source: 'Epoch AI', url: 'https://epoch.ai/benchmarks' } });
  r.remember('epoch', rows);
}

const DIR_HELPERS = /^_|^(?:utils?|common|helpers?|shared|base|metrics?|templates?|demo|collections?|tests?|__pycache__)$/i;

/** Folder names in a GitHub repo directory as of the commit before FROM, for first-run diffs. */
async function githubDirsBefore(r: Reader, apiRepo: string, path: string): Promise<string[]> {
  type Entry = { name: string; type: string };
  const gh = { headers: githubHeaders() };
  const [base] = await r.json<{ sha: string }[]>(`${apiRepo}/commits?path=${encodeURIComponent(path)}&until=${FROM}T00:00:00Z&per_page=1`, gh);
  if (!base?.sha) return [];
  const list = await r.json<Entry[]>(`${apiRepo}/contents/${path}?ref=${base.sha}`, gh);
  return list.filter((e) => e.type === 'dir' && !DIR_HELPERS.test(e.name)).map((e) => e.name);
}

export async function inspectEvals(r: Reader) {
  type Entry = { name: string; type: string };
  const REPO = 'https://api.github.com/repos/UKGovernmentBEIS/inspect_evals';
  const gh = { headers: githubHeaders() };
  const [regList, srcList] = await Promise.all([
    r.json<Entry[]>(`${REPO}/contents/register`, gh),
    r.json<Entry[]>(`${REPO}/contents/src/inspect_evals`, gh),
  ]);
  const regDirs = regList.filter((e) => e.type === 'dir' && !DIR_HELPERS.test(e.name)).map((e) => e.name);
  const srcDirs = srcList.filter((e) => e.type === 'dir' && !DIR_HELPERS.test(e.name)).map((e) => e.name);
  if (!regDirs.length || !srcDirs.length) throw new Error('inspect_evals returned an empty task directory');
  r.read(new Set([...regDirs, ...srcDirs]).size);
  const regAdded = regDirs.length ? await r.fresh('inspect', regDirs) : [];
  const srcAdded = srcDirs.length ? await r.fresh('inspectSrc', srcDirs, () => githubDirsBefore(r, REPO, 'src/inspect_evals')) : [];
  const emitted = new Set<string>();
  for (const [d, subdir] of [...regAdded.map((d) => [d, 'register'] as const), ...srcAdded.map((d) => [d, 'src/inspect_evals'] as const)]) {
    if (emitted.has(d)) continue;
    emitted.add(d);
    const nm = humanize(d);
    r.add(
      { key: key(nm), name: nm, title: nm, url: `https://github.com/UKGovernmentBEIS/inspect_evals/tree/main/${subdir}/${d}`, stageA: 5, general: true },
      { registry: { source: 'Inspect Evals', url: 'https://github.com/UKGovernmentBEIS/inspect_evals' } },
    );
  }
  r.remember('inspect', regDirs);
  r.remember('inspectSrc', srcDirs);
}

// EvalScope (ModelScope) and OpenCompass: lightweight folder-diff readers over benchmark config directories.
export async function evalscope(r: Reader) {
  type Entry = { name: string; type: string };
  const REPO = 'https://api.github.com/repos/modelscope/evalscope';
  const PATH = 'evalscope/benchmarks';
  const list = await r.json<Entry[]>(`${REPO}/contents/${PATH}`, { headers: githubHeaders() });
  const dirs = list.filter((e) => e.type === 'dir' && !DIR_HELPERS.test(e.name)).map((e) => e.name);
  r.read(dirs.length);
  for (const d of await r.fresh('evalscope', dirs, () => githubDirsBefore(r, REPO, PATH))) {
    const nm = humanize(d);
    const url = `https://github.com/modelscope/evalscope/tree/main/${PATH}/${d}`;
    r.add({ key: key(nm), name: nm, title: `${nm} in EvalScope`, url, stageA: 5, general: true }, { registry: { source: 'EvalScope', url: 'https://github.com/modelscope/evalscope' } });
  }
  r.remember('evalscope', dirs);
}

export async function opencompass(r: Reader) {
  type Entry = { name: string; type: string };
  const REPO = 'https://api.github.com/repos/open-compass/opencompass';
  const PATH = 'opencompass/configs/datasets';
  const list = await r.json<Entry[]>(`${REPO}/contents/${PATH}`, { headers: githubHeaders() });
  const dirs = list.filter((e) => e.type === 'dir' && !DIR_HELPERS.test(e.name)).map((e) => e.name);
  r.read(dirs.length);
  for (const d of await r.fresh('opencompass', dirs, () => githubDirsBefore(r, REPO, PATH))) {
    const nm = humanize(d);
    const url = `https://github.com/open-compass/opencompass/tree/main/${PATH}/${d}`;
    r.add({ key: key(nm), name: nm, title: `${nm} in OpenCompass`, url, stageA: 5, general: true }, { registry: { source: 'OpenCompass', url: 'https://github.com/open-compass/opencompass' } });
  }
  r.remember('opencompass', dirs);
}

// Harbor's official registry: the datasets the Terminal-Bench team itself adapted and lists in its CLI
// (registry.json in laude-institute/harbor). Unlike the open hub below, each entry is a published benchmark, so
// every new one counts as a find on its own. The file also lists every task, so only names and descriptions are kept.
export async function harborRegistry(r: Reader) {
  type D = { name: string; version?: string; description?: string };
  const list = await r.json<D[]>('https://raw.githubusercontent.com/laude-institute/harbor/main/registry.json', { timeout: 100_000 });
  const latest = new Map<string, D>();
  for (const d of list) latest.set(d.name, d);
  const names = [...latest.keys()];
  r.read(names.length);
  for (const n of await r.fresh('harborRegistry', names)) {
    const desc = latest.get(n)?.description ?? '';
    const nm = hubName(n, desc);
    r.add(
      { key: key(nm), name: nm, title: desc.slice(0, 160) || nm, url: 'https://github.com/laude-institute/harbor/blob/main/registry.json', stageA: 5, general: true },
      { registry: { source: 'Harbor official registry', url: 'https://github.com/laude-institute/harbor' } },
    );
  }
  r.remember('harborRegistry', names);
}

export async function hfOfficial(r: Reader) {
  type D = { id: string };
  const list = await r.json<D[]>('https://huggingface.co/api/datasets?filter=benchmark:official&sort=createdAt&direction=-1&limit=100');
  const ids = list.map((d) => d.id);
  r.read(ids.length);
  for (const id of await r.fresh('hfOfficial', ids)) {
    const nm = id.split('/')[1] ?? id;
    r.add(
      { key: key(nm), name: nm, title: id, url: `https://huggingface.co/datasets/${id}`, org: id.split('/')[0], stageA: 5, general: true },
      { registry: { source: 'Hugging Face benchmark datasets', url: `https://huggingface.co/datasets/${id}` } },
    );
  }
  r.remember('hfOfficial', ids);
}

/** The name a hub entry gives itself: "ExtractBench Pro: 100 synthetic..." for the slug extractbench-pro. */
export function hubName(slug: string, description: string): string {
  const k = key(slug.replace(/[-_]v?\d+(?:\.\d+)*$/i, ''));
  // A period inside a version number does not end the name.
  const head = description.split(/[:(—–]|\.(?!\d)/, 1)[0].trim();
  if (head.length <= 40 && key(head).startsWith(k.slice(0, Math.max(4, k.length - 2)))) return head;
  return names(description).find((n) => key(n) === k || key(n).startsWith(k) || k.startsWith(key(n))) ?? slug;
}

// Harbor Hub, the task-set registry from the Terminal-Bench team. Its terms have no clause against reading
// the public listing. This is the read-only query its open-source CLI makes, with the publishable key the
// CLI ships (src/harbor/auth/constants.py in harbor-framework/harbor).
const HARBOR = 'https://ofhuhcpkvzjlejydnvyd.supabase.co/rest/v1';
const HARBOR_KEY = 'sb_publishable_Z-vuQbpvpG-PStjbh4yE0Q_e-d3MTIH';
export async function harbor(r: Reader) {
  type V = { version: string; description: string | null; published_at: string | null; yanked_at: string | null };
  type P = { name: string; created_at: string; org: { name: string } | null; dataset_version: V[] };
  // Ordered by name, with the date read here: the server stops a query that filters or sorts datasets by date
  // ("canceling statement due to statement timeout", HTTP 500).
  const q = 'select=name,created_at,org:org_id(name),dataset_version(version,description,published_at,yanked_at)&type=eq.dataset&visibility=eq.public&is_temporary=eq.false&order=name';
  const all: P[] = [];
  for (let offset = 0; offset < 20_000; offset += 1000) {
    const page = await r.json<P[]>(`${HARBOR}/package?${q}&limit=1000&offset=${offset}`, { headers: { apikey: HARBOR_KEY, authorization: `Bearer ${HARBOR_KEY}` }, tries: 4, wait: 5000 });
    all.push(...page);
    if (page.length < 1000) break;
  }
  const list = all.filter((p) => p.created_at.slice(0, 10) >= FROM);
  r.read(list.length);
  for (const p of list) {
    const live = p.dataset_version.filter((v) => !v.yanked_at).sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''));
    if (!live.length || !p.org) continue;
    const desc = live[0].description ?? '';
    // test uploads and vague entries stay out; the listing is open to anyone with an account
    if (hubStageA(`${p.org.name} ${p.name}`, desc) < 5) continue;
    const url = `https://hub.harborframework.com/datasets/${p.org.name}/${p.name}`;
    const nm = hubName(p.name, desc);
    r.add(
      { key: key(nm), name: nm, title: desc.slice(0, 160) || nm, url, repo: url, org: p.org.name, stageA: 5, general: GENERAL.test(desc) || /agent|terminal|task/i.test(desc), niche: NICHE.test(desc) },
      { registry: { source: 'Harbor Hub', url } },
    );
  }
}

// Prime Intellect's Environments Hub. Anyone can publish, and most entries are training environments, so
// a find here counts as one feed: it needs a second source or a known maker to reach the catalog list.
// This is the public listing call its official CLI makes (`prime env list`), with no account.
export async function primeHub(r: Reader) {
  type E = { name: string; description: string | null; owner: { name: string; type: string } | null; created_at: string; tags: string[] | null; stars: number; visibility: string };
  const list: E[] = [];
  for (let offset = 0; offset < 500; offset += 100) {
    const page = await r.json<{ data: E[] }>(`https://api.primeintellect.ai/api/v1/environmentshub/?include_teams=true&limit=100&offset=${offset}&sort_by=created_at&sort_order=desc`);
    list.push(...page.data);
    if (page.data.length < 100 || page.data.at(-1)!.created_at.slice(0, 10) < FROM) break;
  }
  const recent = list.filter((e) => e.created_at.slice(0, 10) >= FROM && e.visibility === 'PUBLIC' && e.owner);
  r.read(recent.length);
  for (const e of recent) {
    const desc = e.description ?? '';
    const tags = (e.tags ?? []).join(' ');
    const benchLike = /bench|eval|arena|gym|exam|leaderboard/i.test(e.name) || /\bbenchmark\b/i.test(tags);
    const a = hubStageA(e.name, desc) + (/\bbenchmark\b/i.test(tags) ? 2 : 0);
    if (!benchLike || a < 5) continue;
    const url = `https://app.primeintellect.ai/dashboard/environments/${e.owner!.name}/${e.name}`;
    const nm = hubName(e.name, desc);
    r.add(
      { key: key(nm), name: nm, title: desc.slice(0, 160) || nm, url, repo: url, org: e.owner!.name, stars: e.stars, stageA: a, general: GENERAL.test(`${desc} ${tags}`) || /agent|coding|tool/i.test(tags), niche: NICHE.test(desc) },
      { feed: 'Prime Intellect hub' },
    );
  }
}

/** Hugging Face folder names at the newest commit made before the window opened. */
async function hfFoldersBefore(r: Reader, repo: string, path: string): Promise<string[]> {
  type C = { id: string; date: string };
  const commits = await r.json<C[]>(`https://huggingface.co/api/datasets/${repo}/commits/main?limit=1000`, { timeout: 60_000 });
  const base = commits.find((c) => c.date.slice(0, 10) < FROM);
  if (!base) throw new Error(`no commit before ${FROM}`);
  const tree = await r.json<{ type: string; path: string }[]>(`https://huggingface.co/api/datasets/${repo}/tree/${base.id}/${path}`);
  return tree.filter((t) => t.type === 'directory').map((t) => t.path.split('/').pop()!);
}

// Every Eval Ever: a shared store of eval results (MIT). Each data/<collection> folder is one benchmark.
// Folders named for an aggregator rather than a benchmark are left out.
const AGGREGATORS = /artificial[-_]analysis|llm[-_]stats|paperswithcode|^openeval$|^vals[-_]ai$|^wild$|^arena$|^benchpress$|^exgentic$|leaderboard$/i;
export async function everyEvalEver(r: Reader) {
  const REPO = 'evaleval/EEE_datastore';
  const tree = await r.json<{ type: string; path: string }[]>(`https://huggingface.co/api/datasets/${REPO}/tree/main/data`);
  const folders = tree.filter((t) => t.type === 'directory').map((t) => t.path.split('/').pop()!);
  r.read(folders.length);
  for (const f of await r.fresh('everyEvalEver', folders, () => hfFoldersBefore(r, REPO, 'data'))) {
    if (AGGREGATORS.test(f)) continue;
    // "hal-gaia" is GAIA run on the HAL leaderboard, "helm_mmlu" is MMLU in HELM
    const base = f.replace(/^(hal|helm)[-_]/i, '');
    const nm = knownId(base) ? base : f;
    const url = `https://huggingface.co/datasets/${REPO}/tree/main/data/${f}`;
    r.add({ key: key(nm), name: nm, title: `${f} in Every Eval Ever`, url, stageA: 5, general: true }, { registry: { source: 'Every Eval Ever', url } });
  }
  r.remember('everyEvalEver', folders);
}

// VLMEvalKit, OpenCompass's multimodal toolkit (Apache-2.0). Each module under vlmeval/dataset adds support
// for a benchmark. Read through the GitHub API, which github.com/robots.txt points crawlers to.
const VLM = 'https://api.github.com/repos/open-compass/VLMEvalKit';
const VLM_HELPERS = /^(__init__|utils?|.*_base|image_\w+|video_\w+|text_\w+|.*_config|.*_dataset)(\.py)?$/;
export async function vlmevalkit(r: Reader) {
  type F = { name: string; type: string };
  const gh = { headers: githubHeaders() };
  const entries = await r.json<F[]>(`${VLM}/contents/vlmeval/dataset`, gh);
  const list = entries.map((f) => f.name).filter((n) => !VLM_HELPERS.test(n));
  if (!list.length) throw new Error('VLMEvalKit returned no datasets');
  r.read(list.length);
  const added = await r.fresh('vlmevalkit', list, async () => {
    const [base] = await r.json<{ sha: string }[]>(`${VLM}/commits?path=vlmeval/dataset&until=${FROM}T00:00:00Z&per_page=1`, gh);
    return (await r.json<F[]>(`${VLM}/contents/vlmeval/dataset?ref=${base.sha}`, gh)).map((f) => f.name);
  });
  // Keep the request budget without marking the unprocessed tail as seen.
  const deferred = new Set(added.slice(20));
  for (const file of added.slice(0, 20)) {
    let nm = humanize(file.replace(/\.py$/, ''));
    if (file.endsWith('.py')) {
      // the module's DATASET_URL keys are the names VLMEvalKit runs it under; the shortest is the base set
      const src = await r.text(`${VLM}/contents/vlmeval/dataset/${encodeURIComponent(file)}`, { headers: { ...githubHeaders(), accept: 'application/vnd.github.raw' } });
      if (!src.trim()) throw new Error('Empty VLMEvalKit module ' + file);
      const block = src.match(/DATASET_URL\s*=\s*\{([\s\S]*?)\}/)?.[1] ?? '';
      const keys = [...block.matchAll(/["']([\w.+-]{3,40})["']\s*:/g)].map((m) => m[1]).sort((a, b) => a.length - b.length);
      const cls = src.match(/^class (\w+)\(/m)?.[1];
      nm = keys[0] ?? cls ?? nm;
    }
    const kind = entries.find(e => e.name === file)?.type === 'dir' ? 'tree' : 'blob';
    const url = `https://github.com/open-compass/VLMEvalKit/${kind}/main/vlmeval/dataset/${encodeURIComponent(file)}`;
    r.add({ key: key(nm), name: nm, title: `${nm} in VLMEvalKit`, url, stageA: 5, general: true }, { registry: { source: 'VLMEvalKit', url } });
  }
  if (deferred.size) r.note(`deferred ${deferred.size} VLMEvalKit additions to the next scan`);
  r.remember('vlmevalkit', list.filter((file) => !deferred.has(file)));
}

// awesome-ai-leaderboard (SAIL Research) and Awesome-CUA, read through the GitHub API.
const AAL = 'https://api.github.com/repos/SAILResearch/awesome-ai-leaderboard';
/** Rows in the README's model-ranking tables: "| [Name](url) | what it ranks |". */
function leaderboardRows(md: string): { name: string; url: string; desc: string }[] {
  const start = md.search(/^## Model Ranking/m);
  const end = md.search(/^## Database Ranking/m);
  const part = md.slice(Math.max(0, start), end > start ? end : undefined);
  return [...part.matchAll(/^\|\s*\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*\|\s*([^|\n]*)/gm)].map((m) => ({ name: m[1].trim(), url: m[2], desc: m[3].trim() }));
}
export async function awesomeAiLeaderboard(r: Reader) {
  const raw = { headers: { ...githubHeaders(), accept: 'application/vnd.github.raw' } };
  const rows = leaderboardRows(await r.text(`${AAL}/readme`, raw));
  r.read(rows.length);
  const ids = rows.map((x) => x.url);
  const added = new Set(
    await r.fresh('awesomeAiLeaderboard', ids, async () => {
      const [base] = await r.json<{ sha: string }[]>(`${AAL}/commits?path=README.md&until=${FROM}T00:00:00Z&per_page=1`, { headers: githubHeaders() });
      return leaderboardRows(await r.text(`${AAL}/contents/README.md?ref=${base.sha}`, raw)).map((x) => x.url);
    }),
  );
  for (const x of rows) {
    if (!added.has(x.url)) continue;
    // sites that rank models across many benchmarks are not benchmarks themselves
    if (/\b(aggregat\w*|across (?:\d+|many|multiple|hundreds of|thousands of) benchmarks|thousands of models|pricing)\b/i.test(x.desc)) continue;
    // a row named like a benchmark counts as a listing; any other leaderboard needs a second source
    const benchLike = names(x.name).length > 0 || /\b(bench(mark)?|eval|arena|exam|gym)\b/i.test(x.name);
    r.add(
      { key: key(x.name), name: x.name, title: x.desc || x.name, url: x.url, repo: x.url.includes('github.com') ? x.url : undefined, stageA: 5, general: true, niche: NICHE.test(x.desc) },
      benchLike ? { registry: { source: 'awesome-ai-leaderboard', url: 'https://github.com/SAILResearch/awesome-ai-leaderboard' } } : { feed: 'awesome-ai-leaderboard' },
    );
  }
  r.remember('awesomeAiLeaderboard', ids);
}

// Awesome-CUA keeps dated records of computer-use benchmarks in data/catalog.jsonl.
export async function awesomeCua(r: Reader) {
  type Rec = { id: string; kind: string; name: string; url: string; summary: string | null; scope: string; review_status: string; evidence: { retrieved_at?: string }[]; links: { rel: string; url: string }[] };
  const text = await r.text('https://api.github.com/repos/reacher-z/Awesome-CUA/contents/data/catalog.jsonl', { headers: { ...githubHeaders(), accept: 'application/vnd.github.raw' }, timeout: 90_000 });
  const recs = text
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l) as Rec)
    .filter((x) => x.kind === 'benchmark' && x.review_status === 'curated' && x.scope !== 'relevance_pending');
  r.read(recs.length);
  const ids = recs.map((x) => x.id);
  // on the first run, the date the scanner first recorded an entry sets the baseline
  const firstSeen = (x: Rec) => x.evidence.map((e) => e.retrieved_at ?? '').filter(Boolean).sort()[0] ?? '';
  const added = new Set(await r.fresh('awesomeCua', ids, async () => recs.filter((x) => firstSeen(x).slice(0, 10) < FROM).map((x) => x.id)));
  // Since 2026-11-06 the list curates old benchmarks and small personal repositories too: it added 127 in a day,
  // most with no stars. So an entry counts as one feed, not a registry listing, and it reaches the catalog list only
  // with stars or a second source. Its records carry no publication date, so the repository's creation date stands
  // in: an entry whose repository is more than 30 days old is not a launch and is skipped.
  const token = Boolean(process.env.GITHUB_TOKEN || process.env.GH_TOKEN);
  let lookups = token ? 300 : 40;
  let old = 0;
  for (const x of recs) {
    if (!added.has(x.id)) continue;
    const repo = githubRepo(x.links.find((l) => l.url.includes('github.com'))?.url ?? x.url);
    const created =
      repo && lookups-- > 0
        ? await r
            .json<{ created_at?: string }>(repo.replace('https://github.com/', 'https://api.github.com/repos/'), { headers: githubHeaders() })
            .then((d) => d.created_at?.slice(0, 10))
            .catch(() => undefined)
        : undefined;
    if (created && created < daysAgo(30)) {
      old++;
      continue;
    }
    r.add({ key: key(x.name), name: x.name, title: x.summary ?? x.name, url: x.url, repo, stageA: 5, general: true }, { feed: 'Awesome-CUA' });
  }
  if (old) r.note(`skipped ${old} older benchmark(s) the list newly curated`);
  r.remember('awesomeCua', ids);
}

// BenchmarkList's public API lists new results, while its entity sitemap also lists
// benchmarks without recent results. Neither is a complete catalog. Keep the last
// inventory and consult the full listing if the API count cannot be reconciled.
// Reference use only (https://benchmarklist.com/agents/). Store names and links
// to original sources, never copied descriptions, scores or third-party text.
const BL = 'https://benchmarklist.com';
const API = BL + '/api/v1';
interface BlEntry {
  id: string;
  name: string;
  source?: string | null;
  description?: string | null;
  links?: Record<string, string>;
}
type BlDetail = Omit<BlEntry, 'id'> & { benchmark_id: string };
const blId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]*$/.test(id);

async function benchmarkInventory(r: Reader) {
  // The provider asks clients to wait at least a minute after a 429. No inline retries.
  const once = { tries: 1 };
  const manifest = await r.json<{ counts: { benchmarks: number } }>(API + '/manifest.json', once);
  const total = manifest.counts?.benchmarks;
  if (!Number.isSafeInteger(total) || total <= 0) throw new Error('Invalid BenchmarkList catalog count');
  const previous = seen.benchmarkList ?? [];
  if (previous.length) {
    const xml = await r.text(BL + '/sitemap-entities.xml', once);
    const listed = parseSitemap(xml).entries.flatMap(({ url }) => {
      const id = /^https:\/\/benchmarklist\.com\/benchmarks\/([^/]+)\/?$/.exec(url)?.[1];
      return blId(id) ? [id] : [];
    });
    if (!listed.length || !/<\/urlset>\s*$/i.test(xml)) throw new Error('Incomplete BenchmarkList sitemap');
    const updates = await r.json<{ count: number; data: { updates: { benchmark_id: string }[] } }>(
      API + '/operations/recent-benchmark-updates.json?days=7&limit=100', once,
    );
    const recent = updates.data?.updates;
    if (!Array.isArray(recent) || recent.length !== updates.count || !recent.every((x) => blId(x.benchmark_id)))
      throw new Error('Incomplete BenchmarkList updates');
    const ids = [...new Set([...previous, ...listed, ...recent.map((x) => x.benchmark_id)])];
    const added = await r.fresh('benchmarkList', ids);
    if (ids.length === total && added.length <= 30) {
      const entries: BlEntry[] = [];
      for (const id of added) {
        const { benchmark } = await r.json<{ benchmark: BlDetail }>(API + '/benchmarks/' + id + '.json', once);
        if (benchmark?.benchmark_id !== id || !benchmark.name?.trim()) throw new Error('Unexpected BenchmarkList detail for ' + id);
        entries.push({ ...benchmark, id });
      }
      r.read(new Set([...listed, ...recent.map((x) => x.benchmark_id)]).size);
      r.note(`${listed.length} benchmark pages, ${recent.length} recent updates, ${entries.length} new records, ${ids.length} known IDs`);
      return { ids, entries };
    }
  }

  // The documented compatibility export is the only complete inventory. Never
  // advance the checkpoint from a partial response or an empty baseline.
  const { benchmarks } = await r.json<{ benchmarks: BlEntry[] }>(API + '/benchmarks.json', { ...once, timeout: 90_000 });
  if (!Array.isArray(benchmarks) || benchmarks.length !== total || !benchmarks.every((b) => blId(b.id) && b.name?.trim()))
    throw new Error('Incomplete BenchmarkList catalog');
  const ids = benchmarks.map((b) => b.id);
  if (new Set(ids).size !== total) throw new Error('Duplicate BenchmarkList IDs');
  const added = new Set(await r.fresh('benchmarkList', ids));
  r.read(ids.length);
  r.note('Checked the complete BenchmarkList inventory');
  return { ids, entries: benchmarks.filter((b) => added.has(b.id)) };
}

export async function benchmarkList(r: Reader) {
  const { ids, entries } = await benchmarkInventory(r);
  for (const x of entries) {
    if (/artificial[_\s-]?analysis/i.test(x.source ?? '')) continue;
    const l = Object.fromEntries(Object.entries(x.links ?? {}).filter(([, u]) => /^https?:\/\//.test(u) && URL.canParse(u)));
    const links = Object.values(l);
    if (!links.length || links.every((u) => /arxiv\.org/.test(u))) continue;
    const repo = githubRepo(l.repository ?? links.find((u) => u.includes('github.com')) ?? '');
    const url = l.repository ?? l.leaderboard ?? l.homepage ?? l.blog ?? l.paper ?? l.dataset ?? links[0];
    const text = `${x.name} ${x.description ?? ''}`;
    r.add(
      { key: key(x.name), name: x.name, title: x.name, url, arxiv: arxivId(l.paper), repo, stageA: hubStageA(x.name, x.description ?? ''), general: GENERAL.test(text), niche: NICHE.test(text) },
      { feed: 'BenchmarkList' },
    );
  }
  r.remember('benchmarkList', ids);
}

/** Name patterns for models released in the last 18 months, with their labs, from data/models.json. */
let recent: { lab: string; re: RegExp }[] | undefined;
function recentModels() {
  if (recent) return recent;
  const cut = daysAgo(550);
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  recent = readJson<{ name: string; lab: string; released?: string }[]>(dataPath('models.json'))
    .filter((m) => (m.released ?? '') >= cut)
    .map((m) => {
      // results tables often drop the brand: "Opus 5.5" for Claude Opus 5.5
      const short = m.name.replace(/^(?:Claude|OpenAI|Google|Meta|xAI)\s+/, '');
      const alts = short !== m.name && short.length >= 6 && /\d/.test(short) ? [m.name, short] : [m.name];
      return { lab: m.lab, re: new RegExp(String.raw`(?<![\w.-])(?:${alts.map(esc).join('|')})(?![\w-]|\.\d)`, 'i') };
    });
  return recent;
}

/** How many current models, and from how many labs, the tables in a dataset card name. */
export function resultsModels(card: string): { models: number; labs: number } {
  const tables = card
    .split('\n')
    .filter((l) => /^\s*\|/.test(l))
    .join('\n');
  const hits = recentModels().filter((m) => m.re.test(tables));
  return { models: hits.length, labs: new Set(hits.map((m) => m.lab)).size };
}

// Finish the newest-first listing before reading any cards. A broken later page
// must leave the last successful window intact.
async function hfBenchmarkIds(r: Reader) {
  const feed = 'https://huggingface.co/api/datasets?filter=benchmark&sort=createdAt&direction=-1&limit=1000';
  const ids = new Set<string>();
  const pages = new Set<string>();
  let url = feed;
  while (true) {
    if (pages.has(url)) throw new Error('Repeated Hugging Face dataset cursor');
    pages.add(url);
    const res = await r.request(url);
    const page = await res.json();
    if (!Array.isArray(page) || !page.length) throw new Error('Empty or invalid Hugging Face dataset page');
    let older = false;
    for (const d of page) {
      const date = typeof d?.createdAt === 'string' && isoDate(d.createdAt);
      if (!date || date !== d.createdAt.slice(0, 10) || typeof d.id !== 'string' || !/^[\w-][\w.-]*\/[\w-][\w.-]*$/.test(d.id))
        throw new Error('Invalid Hugging Face dataset ID or creation date');
      if (date < FROM) older = true;
      else if (older) throw new Error('Unordered Hugging Face dataset window');
      else ids.add(d.id);
    }
    if (older) break;
    const links = res.headers.get('link') ?? '';
    const next = links.match(/<([^>]+)>\s*;\s*rel\s*=\s*"?next\b/i)?.[1];
    if (!next) {
      if (page.length >= 1000 || /rel\s*=\s*"?next\b/i.test(links)) throw new Error('Incomplete Hugging Face dataset window');
      break;
    }
    const link = new URL(next, url);
    const cursor = link.searchParams.get('cursor');
    if (link.origin !== 'https://huggingface.co' || link.pathname !== '/api/datasets' || !cursor)
      throw new Error('Unexpected Hugging Face dataset continuation');
    url = feed + '&cursor=' + encodeURIComponent(cursor);
  }
  return [...ids];
}

// New Hugging Face datasets tagged "benchmark" whose card reports results for current models. About 60 datasets a
// day get the tag, most of them uploads with no results. A card table that names at least three current models
// from at least two labs marks a benchmark someone has run. Added 2026-11-05, after the scan missed ShadowBench,
// which Perpetual Research announced only on X and released as a dataset with its results. Over the three weeks
// before, this found about two datasets a day, from lab releases to personal projects, so a find counts as one
// feed: it goes to the watch list until a second source names it or the org is a known one.
export async function hfBenchmarkResults(r: Reader) {
  const ids = await hfBenchmarkIds(r);
  const deferred = new Set<string>();
  // every dataset in the window is new on the first run, since the window itself bounds the work
  const fresh = await r.fresh('hfBenchmarkResults', ids, async () => []);
  for (const id of fresh) {
    // model outputs from a benchmark ("tale_suite_trajectories", "PAT-leaderboard-results") are not a new benchmark
    if (/[-_](?:trajector(?:y|ies)|traces?|outputs?|responses|generations|predictions|completions|logs?|results)$/i.test(id)) continue;
    const card = await r.text(`https://huggingface.co/datasets/${id}/raw/main/README.md`).catch(() => undefined);
    r.signal.throwIfAborted();
    if (!card?.trim() || /^\s*(?:<!doctype html\b|<html\b)/i.test(card)) {
      deferred.add(id);
      continue;
    }
    r.read();
    const { models, labs } = resultsModels(card);
    if (models < 3 || labs < 2) continue;
    const pretty = card.match(/^pretty_name:\s*["']?([^"'\n]+)/m)?.[1]?.trim();
    const heading = card.match(/^#\s+([^\n#]{3,40})$/m)?.[1]?.trim();
    let nm = (pretty?.replace(/\$/g, '') || undefined) ?? (heading && key(heading) === key(id.split('/')[1]) ? heading : undefined) ?? id.split('/')[1];
    // "LegalBench-ID (Indonesian Sovereign Legal Reasoning Benchmark)", "N1M19 (test_1018): VLM agents finding..."
    nm = nm.replace(/\s*\([^)]*\)/g, '').trim();
    if (nm.length > 40) nm = nm.split(/\s*[:—–]\s+/)[0];
    const url = `https://huggingface.co/datasets/${id}`;
    const text = card.replace(/^---[\s\S]*?---/, '').slice(0, 3000);
    r.add(
      { key: key(nm), name: nm, title: id, url, org: id.split('/')[0], stageA: 6, general: GENERAL.test(text), niche: NICHE.test(text) },
      { feed: 'Hugging Face datasets with results' },
    );
  }
  // Only a complete listing reaches this point. Keep the rolling window, except for cards to retry.
  if (deferred.size) r.note(`deferred ${deferred.size} unreadable Hugging Face dataset cards`);
  r.remember('hfBenchmarkResults', ids.filter(id => !deferred.has(id)));
}

// Hugging Face Spaces hosting standalone benchmark leaderboards.
export const HF_SPACE_MIN_LIKES = 15;
export const HF_SPACE_SKIP_AUTHORS = new Set([
  'artificialanalysis',
  'artificial-analysis',
  'openevals',
  'mlabonne',
  'open-llm-leaderboard',
  'open-llm-leaderboard-old',
  'huggingfaceh4',
  'lmarena-ai',
  'lmsys',
  'evaleval',
  'clefourrier',
]);
const HF_SPACE_SKIP_SLUG = /^(?:global-llm-leaderboard|open-llm-leaderboard|huggingface-official-benchmark-leaderboards|awesome-.*leaderboard|test|demo|template|sandbox)/i;
const HF_SPACE_GENERIC_SLUG = /^(?:leaderboard|leaderboards|eval-leaderboard|benchmark-leaderboard|benchmarks?|arena|evals?)$/i;

export interface HfSpace {
  id: string;
  likes?: number;
  private?: boolean;
  tags?: string[];
  createdAt?: string;
  lastModified?: string;
}
export interface ParsedHfSpace {
  id: string;
  author: string;
  name: string;
  likes: number;
  tags: string;
  createdAt: string;
}
export function parseHfSpaces(spaces: HfSpace[]): ParsedHfSpace[] {
  const out: ParsedHfSpace[] = [];
  const seenIds = new Set<string>();
  for (const s of spaces) {
    if (!s.id || s.private || seenIds.has(s.id)) continue;
    seenIds.add(s.id);
    const [author = '', slug = ''] = s.id.split('/');
    if (!author || !slug) continue;
    if (HF_SPACE_SKIP_AUTHORS.has(author.toLowerCase())) continue;
    if (HF_SPACE_SKIP_SLUG.test(slug.replace(/_/g, '-')) || s.id.toLowerCase() === 'huggingface-projects/leaderboard-restart') continue;
    const likes = s.likes ?? 0;
    if (likes < HF_SPACE_MIN_LIKES && !KNOWN_ORGS.test(author)) continue;
    const rawName = HF_SPACE_GENERIC_SLUG.test(slug) ? author : spaceName(slug);
    const name = rawName.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    if (key(name).length < 3 || HF_SPACE_GENERIC_SLUG.test(name)) continue;
    out.push({ id: s.id, author, name, likes, tags: (s.tags ?? []).join(' '), createdAt: (s.createdAt ?? '').slice(0, 10) });
  }
  return out;
}
export async function hfSpaces(r: Reader) {
  const [recent, trending] = await Promise.all([
    r.json<HfSpace[]>('https://huggingface.co/api/spaces?search=leaderboard&sort=lastModified&direction=-1&limit=100'),
    r.json<HfSpace[]>('https://huggingface.co/api/spaces?search=leaderboard&sort=trendingScore&direction=-1&limit=100').catch(() => [] as HfSpace[]),
  ]);
  const combined = [...recent, ...trending];
  r.read(new Set(combined.map((s) => s.id)).size);
  const passing = parseHfSpaces(combined);
  const ids = passing.map((s) => s.id);
  const byId = new Map(passing.map((s) => [s.id, s]));
  const added = await r.fresh('hfSpaces', ids, async () => passing.filter((s) => s.createdAt && s.createdAt < FROM).map((s) => s.id));
  for (const id of added) {
    const s = byId.get(id)!;
    const url = `https://huggingface.co/spaces/${s.id}`;
    const text = `${s.name} ${s.tags}`;
    r.add(
      {
        key: key(s.name),
        name: s.name,
        title: `${s.name} (Hugging Face Space, ${s.likes} likes)`,
        url,
        org: s.author,
        upvotes: s.likes,
        stageA: 5,
        general: GENERAL.test(text) || /\b(?:llm|slm|agent|coding|rag|bench|eval|asr|tts|ocr|vlm|multimodal|math|reason|bio|med)\b/i.test(text),
        niche: NICHE.test(text),
      },
      { feed: 'Hugging Face Spaces' },
    );
  }
  r.remember('hfSpaces', ids);
}

// Generic GitHub harness folder-diff helper for evaluation suites whose tasks live in named directories or modules.
async function githubHarness(
  r: Reader,
  o: {
    seenKey: string;
    repo: string;
    path: string;
    source: string;
    mode?: 'dir' | 'file' | 'both';
    stripSuffix?: RegExp;
    skip?: RegExp;
  },
) {
  type Entry = { name: string; type: string; html_url?: string };
  const apiRepo = `https://api.github.com/repos/${o.repo}`;
  const gh = { headers: githubHeaders() };
  const mode = o.mode ?? 'dir';
  const keep = (e: Entry) => {
    const okType = (mode === 'dir' && e.type === 'dir') || (mode === 'file' && e.type === 'file' && e.name.endsWith('.py')) || (mode === 'both' && (e.type === 'dir' || (e.type === 'file' && e.name.endsWith('.py'))));
    if (!okType) return false;
    const stem = e.name.replace(/\.py$/, '').replace(o.stripSuffix ?? /^$/, '');
    return !!stem && !DIR_HELPERS.test(stem) && !(o.skip && o.skip.test(stem));
  };
  const list = await r.json<Entry[]>(`${apiRepo}/contents/${o.path}`, gh);
  const items = list.filter(keep).map((e) => e.name);
  r.read(items.length);
  const added = await r.fresh(o.seenKey, items, async () => {
    const [base] = await r.json<{ sha: string }[]>(`${apiRepo}/commits?path=${encodeURIComponent(o.path)}&until=${FROM}T00:00:00Z&per_page=1`, gh);
    if (!base?.sha) return [];
    const old = await r.json<Entry[]>(`${apiRepo}/contents/${o.path}?ref=${base.sha}`, gh);
    return old.filter(keep).map((e) => e.name);
  });
  for (const raw of added) {
    const stem = raw.replace(/\.py$/, '').replace(o.stripSuffix ?? /^$/, '');
    const nm = humanize(stem);
    const url = `https://github.com/${o.repo}/${raw.endsWith('.py') ? 'blob' : 'tree'}/main/${o.path}/${raw}`;
    r.add({ key: key(nm), name: nm, title: `${nm} in ${o.source}`, url, stageA: 5, general: true }, { registry: { source: o.source, url: `https://github.com/${o.repo}` } });
  }
  r.remember(o.seenKey, items);
}

// EleutherAI lm-evaluation-harness (MIT): standard few-shot evaluation harness with task folders under lm_eval/tasks.
export const lmEvalHarness = (r: Reader) =>
  githubHarness(r, { seenKey: 'lmEvalHarness', repo: 'EleutherAI/lm-evaluation-harness', path: 'lm_eval/tasks', source: 'EleutherAI lm-evaluation-harness' });

// EvolvingLMMs-Lab lmms-eval: major multimodal, vision, video, and audio evaluation harness.
export const lmmsEval = (r: Reader) =>
  githubHarness(r, { seenKey: 'lmmsEval', repo: 'EvolvingLMMs-Lab/lmms-eval', path: 'lmms_eval/tasks', source: 'lmms-eval' });

// Hugging Face lighteval (MIT): task modules under src/lighteval/tasks/tasks and multilingual/tasks.
export async function lighteval(r: Reader) {
  type Entry = { name: string; type: string };
  const REPO = 'https://api.github.com/repos/huggingface/lighteval';
  const gh = { headers: githubHeaders() };
  const [mainList, multiList] = await Promise.all([
    r.json<Entry[]>(`${REPO}/contents/src/lighteval/tasks/tasks`, gh),
    r.json<Entry[]>(`${REPO}/contents/src/lighteval/tasks/multilingual/tasks`, gh),
  ]);
  const filter = (list: Entry[], prefix: string) =>
    list
      .filter((e) => (e.type === 'dir' || (e.type === 'file' && e.name.endsWith('.py'))) && !DIR_HELPERS.test(e.name.replace(/\.py$/, '')))
      .map((e) => `${prefix}/${e.name}`);
  // The two directories share one baseline. Losing either makes old tasks look newly added on recovery.
  const main = filter(mainList, 'src/lighteval/tasks/tasks');
  const multi = filter(multiList, 'src/lighteval/tasks/multilingual/tasks');
  if (!main.length || !multi.length) throw new Error('lighteval returned an empty task directory');
  const items = [...main, ...multi];
  r.read(items.length);
  for (const rel of await r.fresh('lighteval', items)) {
    const raw = rel.split('/').pop()!;
    const nm = humanize(raw.replace(/\.py$/, ''));
    const url = `https://github.com/huggingface/lighteval/${raw.endsWith('.py') ? 'blob' : 'tree'}/main/${rel}`;
    r.add({ key: key(nm), name: nm, title: `${nm} in lighteval`, url, stageA: 5, general: true }, { registry: { source: 'lighteval', url: 'https://github.com/huggingface/lighteval' } });
  }
  r.remember('lighteval', items);
}

// Stanford CRFM HELM (Apache-2.0): each benchmark scenario lives as a *_scenario.py module under src/helm/benchmark/scenarios.
export const stanfordHelm = (r: Reader) =>
  githubHarness(r, {
    seenKey: 'stanfordHelm',
    repo: 'stanford-crfm/helm',
    path: 'src/helm/benchmark/scenarios',
    source: 'Stanford HELM',
    mode: 'file',
    stripSuffix: /_scenario$/,
    skip: /^(?:scenario|test_|audio_language|vision_language|image_generation)/i,
  });

// Ai2 OLMES (Apache-2.0): Ai2's reproducible evaluation suite behind OLMo and Molmo model cards.
export const olmes = (r: Reader) =>
  githubHarness(r, { seenKey: 'olmes', repo: 'allenai/olmes', path: 'oe_eval/tasks/oe_eval_tasks', source: 'Ai2 OLMES', mode: 'both', skip: /^codex_/i });

// Groq OpenBench (MIT): Inspect-backed open benchmark runner adding eval modules under src/openbench/evals.
export const openbench = (r: Reader) =>
  githubHarness(r, { seenKey: 'openbench', repo: 'groq/openbench', path: 'src/openbench/evals', source: 'OpenBench', mode: 'both' });

// EuroEval (MIT): European multilingual benchmark registry defined in src/euroeval/dataset_configs/*.py.
export interface EuroEvalDataset {
  id: string;
  name: string;
  hfId?: string;
}
export function parseEuroEvalConfig(py: string): EuroEvalDataset[] {
  const out: EuroEvalDataset[] = [];
  for (const m of py.matchAll(/DatasetConfig\(([\s\S]*?)\n\)/g)) {
    const blk = m[1];
    const id = blk.match(/\bname\s*=\s*["']([^"']+)["']/)?.[1]?.trim();
    if (!id) continue;
    const pretty = blk.match(/\bpretty_name\s*=\s*["']([^"']+)["']/)?.[1]?.trim() ?? id;
    // Current configs use source, which can also be a URL or a local loader.
    const ref = blk.match(/\bhuggingface_id\s*=\s*["']([^"']+)["']/)?.[1] ??
      blk.match(/\bsource\s*=\s*["']([^"']+)["']/)?.[1];
    const hfId = ref && /^[\w-][\w.-]*\/[\w-][\w.-]*$/.test(ref) ? ref : undefined;
    out.push({ id, name: pretty, hfId });
  }
  return out;
}
export async function euroeval(r: Reader) {
  type Entry = { name: string; type: string; download_url?: string };
  const gh = { headers: githubHeaders() };
  const list = await r.json<Entry[]>('https://api.github.com/repos/EuroEval/EuroEval/contents/src/euroeval/dataset_configs', gh);
  const files = list.filter((e) => e.type === 'file' && e.name.endsWith('.py') && !e.name.startsWith('_'));
  if (!files.length || files.some(f => !f.download_url)) throw new Error('Incomplete EuroEval config listing');
  const parsed: EuroEvalDataset[] = [];
  for (let i = 0; i < files.length; i += 6) {
    const texts = await Promise.all(files.slice(i, i + 6).map((f) => r.text(f.download_url!, { timeout: 20_000 })));
    for (const t of texts) {
      if (!t.trim()) throw new Error('Empty EuroEval configuration');
      const entries = parseEuroEvalConfig(t);
      if (!entries.length && t.includes('DatasetConfig(')) throw new Error('Unrecognized EuroEval configuration');
      parsed.push(...entries);
    }
  }
  if (!parsed.length) throw new Error('EuroEval returned no datasets');
  const byId = new Map(parsed.map((d) => [d.id, d]));
  const ids = [...byId.keys()];
  r.read(ids.length);
  for (const id of await r.fresh('euroeval', ids)) {
    const d = byId.get(id)!;
    const url = d.hfId ? `https://huggingface.co/datasets/${d.hfId}` : 'https://euroeval.com/';
    r.add({ key: key(d.name), name: d.name, title: `${d.name} in EuroEval`, url, stageA: 5, general: true }, { registry: { source: 'EuroEval', url: 'https://euroeval.com/' } });
  }
  r.remember('euroeval', ids);
}

// Hugging Face Benchmark Collections: curated community and lab benchmark collections on the Hub.
export interface HfCollection {
  slug?: string;
  title?: string;
  upvotes?: number;
  items?: { id?: string; type?: string; likes?: number }[];
}
export function parseHfCollections(cols: HfCollection[]): { id: string; name: string; org: string; url: string; likes: number; collection: string }[] {
  const out: { id: string; name: string; org: string; url: string; likes: number; collection: string }[] = [];
  const seenIds = new Set<string>();
  for (const c of cols) {
    for (const it of c.items ?? []) {
      if (!it.id || (it.type !== 'dataset' && it.type !== 'space') || seenIds.has(it.id)) continue;
      const [org = '', slug = ''] = it.id.split('/');
      if (!org || !slug || HF_SPACE_SKIP_AUTHORS.has(org.toLowerCase())) continue;
      seenIds.add(it.id);
      const name = slug.replace(/[-_ ]+leaderboards?$/i, '').replace(/_/g, ' ').trim();
      if (key(name).length < 3) continue;
      out.push({ id: it.id, name, org, url: `https://huggingface.co/${it.type}s/${it.id}`, likes: it.likes ?? 0, collection: c.title ?? c.slug ?? 'HF collection' });
    }
  }
  return out;
}
export async function hfCollections(r: Reader) {
  const token = process.env.HF_TOKEN;
  const headers = token ? { authorization: `Bearer ${token}` } : undefined;
  const cols = await r.json<HfCollection[]>('https://huggingface.co/api/collections?q=benchmark&sort=upvotes&limit=25', { headers, timeout: 30_000 });
  const items = parseHfCollections(cols);
  r.read(items.length);
  const byId = new Map(items.map((x) => [x.id, x]));
  const ids = [...byId.keys()];
  for (const id of await r.fresh('hfCollections', ids)) {
    const it = byId.get(id)!;
    r.add(
      { key: key(it.name), name: it.name, title: `${it.name} (${it.collection})`, url: it.url, org: it.org, upvotes: it.likes, stageA: 5, general: true, niche: NICHE.test(it.name) },
      { feed: 'Hugging Face Collections' },
    );
  }
  r.remember('hfCollections', ids);
}

// Curated open benchmark lists on GitHub: awesome-ai-benchmarks and LLM-Agent-Benchmark-List (Apache-2.0).
const AWESOME_BENCH_REPOS = [
  { repo: 'panilya/awesome-ai-benchmarks', label: 'awesome-ai-benchmarks' },
  { repo: 'zhangxjohn/LLM-Agent-Benchmark-List', label: 'LLM-Agent-Benchmark-List' },
];
const GENERIC_LINK_TEXT = /^(?:paper|code|github|repo|dataset|leaderboard|website|homepage|link|arxiv|pdf|hf|huggingface|here|blog|demo|docs?|project(?: page)?)$/i;
interface BenchmarkLink {
  name: string;
  url: string;
  site?: string;
  repo?: string;
  dataset?: string;
  /** Keep the original URL history even when a single list item supplies several links. */
  refs?: string[];
}

// One list uses markdown links. The other has a bold name, a description and
// indented links. Keep the paper, project and code together as one candidate.
export function parseAwesomeBenchmarkLinks(md: string): BenchmarkLink[] {
  const out: BenchmarkLink[] = [];
  const seenUrls = new Set<string>();
  function allowedLink(url: string) {
    return projectLink(url) &&
      !/(?:^|\.)(?:artificialanalysis\.ai|img\.shields\.io)$/i.test(new URL(url).hostname.replace(/\.+$/, ''));
  }
  for (const m of md.matchAll(/^-\s+\*\*([^*\n]{2,100})\*\*\s+-\s+[^\n]*\n((?:[ \t]+-[^\n]*(?:\n|$))+)/gm)) {
    const name = m[1].trim();
    const fields = new Map<string, string>();
    for (const [, kind, url] of m[2].matchAll(/^[ \t]+- (Paper|Code|Website|Leaderboard|Dataset):\s+(https?:\/\/\S+)/gm)) {
      if (allowedLink(url)) fields.set(kind, url);
    }
    const site = fields.get('Leaderboard') ?? fields.get('Website');
    const repo = githubRepo(fields.get('Code') ?? '');
    const url = fields.get('Paper') ?? site ?? fields.get('Code') ?? fields.get('Dataset');
    if (!url || key(name).length < 3) continue;
    for (const link of fields.values()) seenUrls.add(link);
    out.push({ name, url, ...(site && site !== url ? { site } : {}), ...(repo ? { repo } : {}) });
  }
  // Each dated entry in LLM-Agent-Benchmark-List has a bold paper title and
  // bracketed links on that same line. Never join entries on a generic label.
  for (const m of md.matchAll(/^- \[\d{4}\/\d\d\] \*\*([^\n]+?)\*\*([^\n]*)/gm)) {
    const name = m[1].replace(/[*]+/g, '').trim().replace(/\.$/, '');
    if (key(name).length < 3 || GENERIC_LINK_TEXT.test(name)) continue;
    const links = [...m[2].matchAll(/\[\[(paper|code|project page|website|dataset)\]\((https?:\/\/[^)\s]+)\)\]/gi)]
      .filter(([, , url]) => allowedLink(url));
    const fields = new Map(links.map(([, kind, url]) => [kind.toLowerCase(), url]));
    if (!fields.size || fields.size !== links.length) continue;
    const paper = fields.get('paper');
    if (paper && new URL(paper).hostname === 'arxiv.org' &&
        !/^\/(?:abs|pdf|html|ftp\/arxiv\/papers\/\d{4})\/\d{2}(?:0[1-9]|1[0-2])\.\d{4,5}(?:v[1-9]\d*)?(?:\.pdf)?$/.test(new URL(paper).pathname)) continue;
    const project = fields.get('project page');
    const repo = githubRepo(fields.get('code') ?? '') ?? githubRepo(project ?? '');
    const site = fields.get('website') ?? (project && !githubRepo(project) ? project : undefined);
    const dataset = fields.get('dataset');
    const url = paper ?? project ?? fields.get('code') ?? site ?? dataset;
    if (!url || (!paper && !repo && !dataset && !fields.has('website'))) continue;
    const refs = [...new Set(fields.values())];
    if (refs.every(ref => seenUrls.has(ref))) continue;
    for (const ref of refs) seenUrls.add(ref);
    out.push({ name, url, refs, ...(repo ? { repo } : {}), ...(site && site !== url ? { site } : {}),
      ...(dataset && dataset !== url ? { dataset } : {}) });
  }
  // Some lists wrap generic links in a second pair of brackets. Using "[project page"
  // as a name joins unrelated repositories in the discovery queue.
  for (const m of md.matchAll(/\[(\[)?([^\[\]\n]{3,60})\]\((https?:\/\/[^)\s]+)\)/g)) {
    let name = m[2].replace(/[*_`]+/g, '').trim();
    const url = m[3].trim();
    if (!allowedLink(url) || seenUrls.has(url)) continue;
    if (GENERIC_LINK_TEXT.test(name)) {
      if (!m[1] && !/^project page$/i.test(name)) continue;
      const { hostname, pathname } = new URL(url);
      const path = pathname.slice(1).replace(/\/$/, '');
      const paper = path.match(/^(?:abs|pdf|html)\/(\d{4}\.\d{4,5})(?:v[1-9]\d*)?(?:\.pdf)?$/)?.[1];
      if (hostname === 'arxiv.org' && paper) name = 'arXiv ' + paper;
      else if (hostname === 'github.com' && /^[\w.-]+\/[\w.-]+$/.test(path)) name = 'GitHub ' + path;
      else if (hostname === 'huggingface.co' && /^(?:datasets|spaces)\/[\w.-]+\/[\w.-]+$/.test(path)) name = 'Hugging Face ' + path;
      else continue;
    }
    if (key(name).length < 3) continue;
    if (!(names(name).length || /\b(bench|eval|arena|exam|gym|leaderboard)\b/i.test(name) || /arxiv\.org|github\.com|huggingface\.co/.test(url))) continue;
    seenUrls.add(url);
    out.push({ name, url });
  }
  return out;
}
export async function awesomeAiBenchmarks(r: Reader) {
  const raw = { headers: { ...githubHeaders(), accept: 'application/vnd.github.raw' } };
  const all: (BenchmarkLink & { ids: string[]; label: string })[] = [];
  for (const spec of AWESOME_BENCH_REPOS) {
    const md = await r.text(`https://api.github.com/repos/${spec.repo}/readme`, raw);
    const links = parseAwesomeBenchmarkLinks(md);
    if (!links.length) throw new Error('No benchmark links in ' + spec.repo);
    for (const row of links) {
      const refs = spec.repo === 'panilya/awesome-ai-benchmarks' ? [key(row.name)] : row.refs ?? [row.url];
      all.push({ ...row, ids: refs.map(ref => spec.repo + ':' + ref), label: spec.label });
    }
  }
  r.read(all.length);
  const ids = [...new Set(all.flatMap(x => x.ids))];
  const fresh = new Set(await r.fresh('awesomeAiBenchmarks', ids));
  for (const x of all) {
    if (!x.ids.some(id => fresh.has(id))) continue;
    r.add(
      { key: arxivId(x.url) ?? key(x.name), name: x.name, title: x.name, url: x.url, arxiv: arxivId(x.url), repo: x.repo ?? githubRepo(x.url), site: x.site, dataset: x.dataset, stageA: 5, general: true, niche: NICHE.test(x.name) },
      { feed: x.label },
    );
  }
  r.remember('awesomeAiBenchmarks', ids);
}
