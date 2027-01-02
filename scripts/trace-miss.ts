// Finds out why the almanac did not have a benchmark. Run it each time a reader sends one that is missing.
//
// A miss has one of four causes, and each has its own repair:
//   reach    no source that the readers read ever named it: add a source, or a search to an existing one
//   filter   a reader met it and dropped it: change that reader's filter
//   name     a record or a left-out find has the same name, and the check took the two for one: compare them by hand
//   backlog  it waits in the queue: review the queue
//
// The script checks the catalog, sends the benchmark through the name check in the forms that sources use, looks in
// the queue's history, and searches the public indexes that list new benchmarks. It changes nothing.
//
// usage: node scripts/trace-miss.ts "DeployBench" --url https://robotdeploybench.org/ --url https://github.com/robotdeploybench/deploybench
//          [--maker "Mu Robotics"] [--since 2026-12-10] [--offline]
//   Give every link you know: its site, repository, paper and dataset. --since is a day shortly before its release.
import { execFileSync } from 'node:child_process';
import { ROOT, daysAgo, dataPath, fetchJson, fetchText, githubHeaders, key, readJson } from './lib/util.ts';
import { arxivId, knownFind, ownHome } from './lib/discover/core.ts';
import { modelsIn, presentsBenchmark, repoFind, type Repo } from './lib/discover/github-search.ts';

type Row = { id: string; name: string; org?: string; aliases?: string[]; links?: Record<string, string>; evidence?: string[] };
const host = (u: string) => (URL.canParse(u) ? new URL(u).hostname.toLowerCase().replace(/^www\./, '') : '');
const repoOf = (urls: string[]) => urls.find((u) => /^https?:\/\/github\.com\/[\w.-]+\/[\w.-]+/i.test(u));
const siteOf = (urls: string[]) => urls.find((u) => !/(?:^|\.)(?:github\.com|arxiv\.org|huggingface\.co|x\.com|kaggle\.com)$/.test(host(u)));

type Find = Parameters<typeof knownFind>[0];
/** The forms in which a source can name the benchmark, from a bare mention to its own launch. */
export function forms(name: string, urls: string[], maker?: string): [string, Find][] {
  const base = { key: key(name), name, title: name };
  const [repo, site] = [repoOf(urls), siteOf(urls)];
  const paper = urls.map(arxivId).find(Boolean);
  const data = urls.find((u) => /huggingface\.co/i.test(u));
  const post = 'https://x.com/someone/status/1';
  const out: [string, Find][] = [
    ['a mention with no link', { ...base }],
    ['a launch post, maker not named', { ...base, url: post, introduced: true }],
  ];
  if (maker) out.push(['a launch post that names the maker', { ...base, url: post, introduced: true, org: maker }]);
  if (site) out.push(['a newsletter that links its site', { ...base, url: site }]);
  if (repo) out.push(['a newsletter that links its repository', { ...base, url: repo, repo }]);
  if (repo) out.push(['GitHub search', { ...base, url: site ?? repo, repo, site, introduced: true }]);
  if (paper) out.push(['its paper', { ...base, url: `https://arxiv.org/abs/${paper}`, arxiv: paper, introduced: true }]);
  if (data) out.push(['a dataset page on Hugging Face', { ...base, url: data, dataset: data.match(/huggingface\.co\/(?:datasets\/)?([\w.-]+\/[\w.-]+)/i)?.[1] }]);
  return out;
}

/** Records and left-out finds with the benchmark's name or one of its links. */
export function relatives(name: string, urls: string[], rows: Row[], rejected: { name: string; url?: string; reason?: string }[]) {
  const k = key(name);
  const plain = (s: string) => key(s.replace(/\s*\(.*?\)\s*/g, ' '));
  const clean = (u: string) => u.toLowerCase().replace(/^https?:\/\/(?:www\.)?/, '').replace(/[#?].*$/, '').replace(/\/$|\.git$/g, '');
  const ours = new Set(urls.map(clean));
  const linked = (list: (string | undefined)[]) => list.some((u) => u && ours.has(clean(u)));
  return {
    byLink: rows.filter((b) => linked([...Object.values(b.links ?? {}), ...(b.evidence ?? [])])),
    byName: rows.filter((b) => [b.id, b.name, ...(b.aliases ?? [])].some((n) => plain(n) === k)),
    leftOut: rejected.filter((r) => plain(r.name) === k || linked([r.url])),
  };
}

async function main() {
  const all = (flag: string) => process.argv.flatMap((a, i) => (a === flag ? [process.argv[i + 1]] : []));
  const name = process.argv[2];
  if (!name || name.startsWith('--')) throw new Error('usage: node scripts/trace-miss.ts "<name>" --url <link> [--url <link>] [--maker <name>] [--since YYYY-MM-DD] [--offline]');
  const [urls, maker, since] = [all('--url'), all('--maker')[0], all('--since')[0] ?? daysAgo(45)];
  const print = (head: string, lines: string[], none = 'nothing') => console.log(`\n${head}\n${(lines.length ? lines : [none]).map((l) => `  ${l}`).join('\n')}`);

  // 1. the catalog
  const rows = readJson<Row[]>(dataPath('benchmarks.json'));
  const rejected = readJson<{ rejected: { name: string; url?: string; reason?: string }[] }>(dataPath('reviewed.json')).rejected;
  const rel = relatives(name, urls, rows, rejected);
  print('1. Records with one of its links', rel.byLink.map((b) => `${b.id}: ${b.name}, ${b.org}`));
  print('   Records with its name', rel.byName.map((b) => `${b.id}: ${b.name}, ${b.org}, ${Object.values(b.links ?? {})[0] ?? 'no link'}`));
  print('   Left-out finds with its name or link', rel.leftOut.map((r) => `${r.name}, ${r.url}: ${(r.reason ?? '').slice(0, 140)}`));

  // 2. the name check
  const tries = forms(name, urls, maker).map(([form, find]) => [form, knownFind(find)] as const);
  print('2. What the name check says when a source gives it as', tries.map(([form, id]) => `${(id ? `matches ${id}` : 'new').padEnd(28)} ${form}`));

  // 3. the queue's history
  const needles = [...new Set([`"${name}"`, ...urls.map((u) => repoOf([u])?.replace(/^https?:\/\//, '') ?? host(u)).filter((h) => h && !/^(?:arxiv\.org|huggingface\.co|x\.com)$/.test(h))])];
  const commits = needles.flatMap((n) => {
    const out = execFileSync('git', ['log', `--since=${since}`, '--format=%h %as %s', '-S', n, '--', 'data/discovered.json', 'data/reviewed.json'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }).trim();
    return out ? out.split('\n').map((l) => `${n}: ${l.slice(0, 100)}`) : [];
  });
  print(`3. Commits since ${since} that put it in the queue or took it out`, commits, 'none: no reader ever queued it');
  if (process.argv.includes('--offline')) return;

  // 4. the public indexes
  const quote = encodeURIComponent(`"${name}"`);
  const from = Date.parse(since) / 1000;
  const site = siteOf(urls);
  const gh = { headers: githubHeaders() };
  type Search = [string, () => Promise<string[]>];
  const searches: Search[] = [
    ['GitHub repositories', async () => {
      const { items } = await fetchJson<{ items: Repo[] }>(`https://api.github.com/search/repositories?q=${quote}+created:>=${since}&sort=stars&per_page=10`, gh);
      return items.map((r) => `${r.html_url}, ${r.stargazers_count} stars, ${r.created_at.slice(0, 10)}: ${(r.description ?? '').slice(0, 90)}`);
    }],
    ...(['datasets', 'spaces', 'models'] as const).map((kind): Search => [`Hugging Face ${kind}`, async () => {
      const list = await fetchJson<{ id: string; likes?: number; createdAt?: string }[]>(`https://huggingface.co/api/${kind}?search=${encodeURIComponent(name)}&sort=createdAt&direction=-1&limit=10`);
      return list.map((d) => `${kind}/${d.id}, ${d.likes ?? 0} likes, ${d.createdAt?.slice(0, 10) ?? ''}`);
    }]),
    ['Hugging Face papers', async () => {
      const list = await fetchJson<{ paper: { id: string; title: string } }[]>(`https://huggingface.co/api/papers/search?q=${encodeURIComponent(name)}`);
      return list.filter((p) => key(p.paper.title).includes(key(name))).slice(0, 8).map((p) => `https://arxiv.org/abs/${p.paper.id}: ${p.paper.title.slice(0, 90)}`);
    }],
    ['Hacker News', async () => {
      const ask = async (q: string, more = '') => (await fetchJson<{ hits: { objectID: string; title?: string; story_title?: string; points?: number }[] }>(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&numericFilters=created_at_i>${from}&hitsPerPage=5${more}`)).hits;
      const hits = [...(await ask(`"${name}"`)), ...(site ? await ask(host(site), '&restrictSearchableAttributes=url') : [])];
      return [...new Map(hits.map((h) => [h.objectID, h])).values()].map((h) => `https://news.ycombinator.com/item?id=${h.objectID}: ${h.title ?? h.story_title ?? 'comment'}`);
    }],
  ];
  if (site) searches.push(['GitHub repositories that link its site', async () => {
    const { items } = await fetchJson<{ items: Repo[] }>(`https://api.github.com/search/repositories?q=${encodeURIComponent(`"${host(site)}" in:readme`)}&per_page=10`, gh);
    return items.map((r) => `${r.html_url}, ${r.stargazers_count} stars`);
  }]);
  const found = await Promise.all(searches.map(async ([index, run]) => [index, await run().catch((e: Error) => [`failed: ${e.message.slice(0, 120)}`])] as const));
  console.log(`\n4. Public indexes since ${since}`);
  for (const [index, lines] of found) console.log(`  ${index}${lines.length ? `\n${lines.map((l) => `    ${l}`).join('\n')}` : ': nothing'}`);

  // 5. the GitHub reader, on its own repository
  const repo = repoOf(urls)?.match(/github\.com\/([\w.-]+\/[\w.-]+)/i)?.[1].replace(/\.git$/, '');
  if (repo) {
    const r = await fetchJson<Repo>(`https://api.github.com/repos/${repo}`, gh);
    const readme = await fetchText(`https://api.github.com/repos/${repo}/readme`, { headers: { ...githubHeaders(), accept: 'application/vnd.github.raw' } }).catch(() => '');
    const find = repoFind(r, readme);
    print('5. The GitHub search reader on its repository', [
      `${r.stargazers_count} stars, created ${r.created_at.slice(0, 10)}, ${modelsIn(readme).length} AI models named in the README`,
      `its description ${presentsBenchmark(r) ? 'presents a benchmark' : 'does NOT present a benchmark'}`,
      find ? `the reader makes a find: ${find.name}, ${find.stageA} points at Stage A, ${find.url}` : 'the reader makes NO find: no named models, or no site or paper',
    ]);
  }

  const wrong = tries.filter(([, id]) => id && !rel.byLink.some((b) => b.id === id)).length;
  const home = urls.map((u) => ownHome(name, u)).find(Boolean);
  print('What this says', [
    rel.byLink.length ? `In the catalog now: ${rel.byLink.map((b) => b.id).join(', ')}. Step 2 shows how a source would meet it today, not how it was missed.` : 'Not in the catalog under any of its links.',
    wrong ? `Name: ${wrong} of ${tries.length} forms are taken for another test with this name. Compare the two by hand.` : 'Name: no form is taken for another test.',
    commits.length ? 'Backlog or review: the queue held it. Read those commits.' : 'Reach or filter: the queue never held it. Look in step 4 for the sources that name it, and check each against data/sources.json.',
    ...(home ? [] : ['It has no site or repository with its own name, so a bare mention of a shared name cannot be told apart.']),
    `Search the web by hand as well: "${name}" benchmark${site ? `, and "${host(site)}"` : ''}. Note each page that names it, and ask whether a reader could have read that page.`,
  ]);
}
if (import.meta.main) await main();
