// New benchmark repositories on GitHub, found through GitHub's own search API. Small teams often launch a benchmark with
// a repository and a website and no paper: DeployBench (robots on factory tasks, December 2026) reached no newsletter,
// hub or paper feed that the almanac reads, and GitHub search lists it under "benchmark robot".
//
// Most repositories that say "benchmark" are tools, speed tests or one person's notes. A repository counts when its name
// or description presents a benchmark, and when it shows results: its README names at least three AI models, or it has a
// website or paper of its own.
import { githubHeaders, key, daysAgo } from '../util.ts';
import { BARE, GENERAL, NICHE, names, phraseNames, type Reader } from './core.ts';
import { WIDE_GENERAL } from './papers.ts';

/** How far back to look. A repository can need weeks to reach MIN_STARS, so the window is longer than the run's. */
const WINDOW_DAYS = 45;
const MIN_STARS = 5;
/** READMEs to read in one run. The rest wait for the next run. */
const README_BUDGET = 150;
export const QUERIES = [
  'benchmark LLM', 'benchmark LLMs', 'benchmark agent', 'benchmark agents', 'benchmark "language models"', 'benchmark "AI models"',
  'benchmark multimodal', 'benchmark VLM', 'benchmark robot', 'benchmark robotics', 'benchmark VLA', 'benchmark "world model"',
  'leaderboard LLM', 'leaderboard agents', 'evaluating "AI agents"',
];

export interface Repo {
  full_name: string;
  name: string;
  owner: { login: string };
  description: string | null;
  homepage: string | null;
  html_url: string;
  stargazers_count: number;
  created_at: string;
  fork?: boolean;
  archived?: boolean;
  topics?: string[];
}

const BENCH_SLUG = /(?:bench(?:mark)?|eval|arena|exam|gym|leaderboard)s?(?:[-_.]?(?:lite|v?\d[\w.]*))?$/i;
/** "A benchmark for robots", "HUMANO: A Large-Scale Benchmark", "Benchmarking computer-use agents", "DeepPCB evaluates AI agents on 14 tasks". */
const PRESENTS = /\b(?:benchmark|leaderboard|evaluation suite|arena)\b(?!\s+(?:tool|toolkit|cli|runner|script|app|harness|platform|dashboard|library|challenge, run)\b)|\bbenchmarking\s+(?!(?:toolkit|tool|cli|each|framework)\b)|\b(?:evaluates?|evaluating|tests? whether|measures?)\b|\blast exam\b/i;
/** Speed tests, local setups, tools, lists and training code. */
const NOT_A_TEST = /\b(tokens?\/s(?:ec)?|tokens per second|tok\/s|throughput|inference (?:engine|server|benchmark|speed)|llama\.cpp|vllm|ollama|lm studio|RTX|DGX|radeon|apple silicon|tesla m\d+|homelab|hardware-roofline|local(?:-| )(?:llms?|ai|model|agent)s?|awesome|curated|MCP server|(?:agent|open) skill|skill\.md|plugin|toolkit|toolbox|zero-dependency|zero-framework|SEO|speculative decoding|unofficial|(?:llm )?gateway|(?:evaluation|agent-evaluation) platform|CLI|on your own prompts|resume|optimizer|dashboard|workbench|red-?teaming|official implementation of [\w-]+ \(|uncensored|local tool|orchestrates|protocol skill|solving an?)\b/i;

/** The description opens with the benchmark: "A benchmark for...", "HUMANO: A Large-Scale Benchmark", "DeepPCB evaluates AI agents". */
const IS_THE_TEST = /^(?:[^:—–·]{1,60}[:—–·]\s*)?(?:(?:an?|the|our|open|official)\s+)?(?:[\w/,-]+\s+){0,7}?(?:benchmark|leaderboard|arena)s?\b|^(?:[^:—–·]{1,60}[:—–·]\s*)?(?:benchmarking|evaluating)\b|^\S+ (?:evaluates|tests) |\bbenchmark for\b/i;
const OPENING = /^(?:(?:the )?(?:official )?(?:github )?(?:repo(?:sitory)?|code(?:base)?|website|implementation)(?: and \w+)? (?:for|of)(?: the)?(?: (?:paper|benchmark))?|introducing)[:\s]+/i;

/** The benchmark's name: "AUBG: a public benchmark" gives the head, else the repository's own name in the README's spelling. */
export function repoName(repo: Repo, readme = ''): string {
  const text = (repo.description ?? '').trim().replace(OPENING, '');
  const head = text.split(/\s*(?::|—|–|·|\s-\s)\s*/)[0].trim();
  const ours = (n: string) => key(repo.name).includes(key(n)) || key(n).includes(key(repo.name));
  if (head && head !== text && head.length <= 40 && head.split(/\s+/).length <= 4 && /[A-Z]/.test(head) && (ours(head) || !BENCH_SLUG.test(repo.name))) return head;
  const named = [...names(text), ...phraseNames(text)].find(ours);
  if (named) return named;
  // "deploybench" is DeployBench in its own README: take the spelling it uses most
  const letters = repo.name.replace(/[^\w]|_/g, '').split('').join('[-_ ]?');
  const count = new Map<string, number>();
  for (const [m] of readme.slice(0, 20_000).matchAll(new RegExp(`(?<![\\w/.-])${letters}(?![\\w/-])`, 'gi'))) if (/[A-Z]/.test(m)) count.set(m, (count.get(m) ?? 0) + 1);
  return [...count].sort((x, y) => y[1] - x[1])[0]?.[0] ?? repo.name;
}

/** Whether a repository presents a test, from its name and description alone. */
export function presentsBenchmark(repo: Repo): boolean {
  const text = repo.description ?? '';
  if (repo.fork || repo.archived || NOT_A_TEST.test(`${repo.name.replace(/[-_]/g, ' ')} ${text}`)) return false;
  return BENCH_SLUG.test(repo.name) || PRESENTS.test(text);
}
/** Whether it tests the kinds of models the almanac covers: its description, its topics or the start of its README says so. */
const aboutModels = (repo: Repo, readme: string) => {
  const text = `${repo.description ?? ''} ${(repo.topics ?? []).join(' ').replace(/-/g, ' ')} ${readme.slice(0, 2500)}`;
  return GENERAL.test(text) || WIDE_GENERAL.test(text) || /\brobot(?:s|ics?)?\b/i.test(text);
};

// current model families, as READMEs write them
const MODEL = /\b(?:GPT[- ]?(?:OSS|\d)[\w.]*(?:[- ](?:Codex|Astra|Terra|mini|pro|nano))?|(?:Claude )?(?:Opus|Sonnet|Haiku|Fable|Mythos)[- ]?\d[\d.]*|Gemini[- ]?(?:Robotics[- ])?\d[\d.]*(?:[- ](?:Pro|Flash|Neon|Titanium|Deep Think))?|Grok[- ]?\d[\d.]*|DeepSeek[- ]?[VR]?\d[\w.]*|Qwen[- ]?\d[\w.]*|Kimi[- ]?K\d[\w.]*|GLM[- ]?\d[\w.]*|MiniMax[- ]?M?\d[\w.]*|Llama[- ]?\d[\w.]*|Mistral[- ]\w+|Muse[- ]\w+|Gemma[- ]?\d[\w.]*|Nemotron[- ]?\w*|InternVL[\d.]*|GR00T[- ]?N?[\d.]*|OpenVLA\w*|MolmoAct\d*|LingBot[- ]VLA|SmolVLA|Diffusion Policy|o[134](?:-mini|-pro)?)\b|(?:π|\bpi)[-_ ]?0(?:\.\d)?/gi;
/** The AI models a README names, each counted once. */
export const modelsIn = (readme: string): string[] =>
  [...new Set((readme.match(MODEL) ?? []).map((m) => m.toLowerCase().replace(/^claude /, '').replace(/[-_\s]+/g, ' ').trim()))];

/** The website a repository gives as its home, when it is a site of its own. */
export function projectSite(repo: Repo): string | undefined {
  const url = (repo.homepage ?? '').trim();
  if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) return;
  return /^(?:www\.)?(?:github\.com|arxiv\.org|x\.com|twitter\.com|npmjs\.com|pypi\.org|discord\.\w+|linkedin\.com|youtube\.com|huggingface\.co)$/i.test(new URL(url).hostname) ? undefined : url;
}

/** The find in a repository, or nothing when its README shows no results and it has no website or paper. */
export function repoFind(repo: Repo, readme: string) {
  const site = projectSite(repo);
  const arxiv = readme.slice(0, 6000).match(/arxiv\.org\/(?:abs|pdf)\/(\d{4}\.\d{4,5})/)?.[1];
  const models = modelsIn(readme).length;
  const test = BENCH_SLUG.test(repo.name) || IS_THE_TEST.test((repo.description ?? '').replace(OPENING, ''));
  // some makers print the results only on their website or in the paper (AUBG, MILLI)
  if (!aboutModels(repo, readme) || (models < 3 && !(test && (site || arxiv)))) return;
  const name = repoName(repo, readme);
  if (BARE.test(name)) return;
  return {
    key: key(name),
    name,
    title: (repo.description ?? name).replace(/\s+/g, ' ').slice(0, 160),
    url: site ?? repo.html_url,
    site,
    repo: repo.html_url,
    org: repo.owner.login,
    arxiv,
    stars: repo.stargazers_count,
    introduced: true,
    // a repository that presents a test and names models is as sure as a launch post. The rest wait for a second source.
    stageA: test && models ? 5 : 4,
    general: true,
    niche: NICHE.test(repo.description ?? ''),
  };
}

export async function githubSearch(r: Reader) {
  const gh = { headers: githubHeaders(), timeout: 30_000 };
  const since = daysAgo(WINDOW_DAYS);
  const found = new Map<string, Repo>();
  let failed = 0;
  // one request after another: the search API allows 30 a minute with a token and 10 without
  const pause = process.env.GITHUB_TOKEN || process.env.GH_TOKEN ? 2100 : 6500;
  for (const [i, words] of QUERIES.entries()) {
    if (r.signal.aborted) break;
    if (i) await new Promise((done) => setTimeout(done, pause));
    const q = `${words} in:name,description,topics created:>=${since} stars:>=${MIN_STARS}`;
    try {
      const page = await r.json<{ items: Repo[]; total_count: number }>(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=created&order=desc&per_page=100`, gh);
      // the newest 100: the older ones were read in earlier runs
      if (page.total_count > 100) r.note(`"${words}" has ${page.total_count} repositories, read the newest 100`);
      for (const repo of page.items) found.set(repo.full_name.toLowerCase(), repo);
    } catch (e) {
      failed++;
      r.note(`"${words}": ${(e as Error).message}`);
    }
  }
  if (failed === QUERIES.length) throw new Error('every GitHub search failed');
  r.read(found.size);
  const passing = [...found.values()].filter(presentsBenchmark).sort((a, b) => b.stargazers_count - a.stargazers_count);
  // the first run reads the whole window, since nothing read GitHub before
  const fresh = new Set(await r.fresh('githubSearch', passing.map((x) => x.full_name), async () => []));
  const queue = passing.filter((x) => fresh.has(x.full_name));
  const done = new Set(passing.filter((x) => !fresh.has(x.full_name)).map((x) => x.full_name));
  let few = 0;
  for (const repo of queue.slice(0, README_BUDGET)) {
    if (r.signal.aborted) break;
    const readme = await r.text(`https://api.github.com/repos/${repo.full_name}/readme`, { headers: { ...githubHeaders(), accept: 'application/vnd.github.raw' }, timeout: 20_000, tries: 1 }).catch(() => '');
    const find = repoFind(repo, readme);
    // results can come after the code, so a repository without them is read again while it is in the window
    if (!find) {
      few++;
      continue;
    }
    done.add(repo.full_name);
    r.add(find, { feed: 'GitHub' });
  }
  if (few) r.note(`${few} repositories show no results yet`);
  if (queue.length > README_BUDGET) r.note(`${queue.length - README_BUDGET} repositories wait for the next run`);
  r.remember('githubSearch', [...done]);
}
