// X, read through Grok. X's terms forbid scraping, so this reader never fetches x.com. Grok Build, xAI's
// command-line agent, searches X with its own tools under the maintainer's Grok sign-in, and this reader asks it for
// the benchmark launches of the scan window. Added 2026-11-06, after ShadowBench, DeepFinance and FrontierPhysics
// launched on X and the scan missed them.
//
// It runs only where Grok Build is installed and signed in (a maintainer's computer), not in GitHub Actions. A scan
// is one short Grok run for each search part and each day of the window, a few at a time (see xSlices). Grok
// may invent post URLs and like counts. Use a separate page that names the benchmark as the review source.
// The mirror disallows automated access. This reader never verifies a post or assigns engagement credit.
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { text as visibleText } from '../html.ts';
import { projectLink } from './project-link.ts';
import { key } from '../util.ts';
import { FROM, TODAY, GENERAL, NICHE, arxivId, githubRepo, seen, type Reader } from './core.ts';

const run = promisify(execFile);

export interface XLaunch {
  name: string;
  org?: string;
  post_url: string;
  links: string[];
  date: string;
  summary?: string;
  likes?: number;
}

const SCHEMA = {
  type: 'object',
  properties: {
    launches: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          org: { type: 'string' },
          post_url: { type: 'string' },
          links: { type: 'array', items: { type: 'string' } },
          date: { type: 'string' },
          summary: { type: 'string' },
          likes: { type: 'integer' },
        },
        required: ['name', 'post_url', 'links', 'date'],
      },
    },
  },
  required: ['launches'],
};

// The search widened on 2026-11-18, after FrontierEE Bench (a company page and one post saying "Today we're
// introducing FrontierEE Bench") launched on X and a scan that returned 3 launches missed it. Names often end in
// "Bench" with no space, and small labs' posts have few likes, so the floor is 20. A Grok turn takes about 45 s, and
// one run doing a dozen searches timed out, so three short runs share the work in parallel. A run that finishes
// keeps its launches when another times out. A test on 2026-11-18 read 4 launches and found 2 new ones.
// On 2026-11-19 and 2026-11-20 the four-search launches run hit its 540 s limit and returned nothing, which missed
// KradleBench and MAC Bench (both launched 2026-11-18), so the launch searches ran as two parts with a longer limit.
// That was not enough: on 2026-11-20 and again on 2026-11-23 the launches part ran out of time and returned nothing
// (the scans in between had no network). The same search took 226 s in one run and more than 840 s in another, so
// since 2026-11-23 each run searches one part for one day, every part runs at most two searches, and a run that
// fails loses only its day, which the next scan searches again.
const ASK = (day: string, next: string) =>
  `Search X for posts made on ${day} (UTC), with since:${day} until:${next}, that announce a NEW AI benchmark, eval, or leaderboard for language models or AI agents: a launch by its makers, not commentary on an existing benchmark, and not a model or product launch.`;
const ANSWER =
  'Check every post with at least 20 likes, from labs, universities and startups alike. Return every launch you find, up to 30, or an empty list if there is none. For each launch, give the benchmark name, the organization, the URL of the announcing post, every non-X link in the post or its thread (paper, site, GitHub, Hugging Face), the post date, a one-sentence summary, and the like count. Return only launches you saw in actual posts. Do not guess links.';
export const X_SEARCHES = {
  launches: 'Run two searches: "new benchmark", and "introducing" with "benchmark".',
  releases: 'Run two searches: "today we\'re introducing" with "bench", and "we\'re releasing" with "eval".',
  names: 'Run two searches: "leaderboard" with "models", and "evals" with "frontier models".',
  bench: 'Run two searches: a new name ending in "Bench" (such as "FrontierEE Bench"), and "best model scored".',
  fields: 'Run two searches, each pairing "benchmark" with a group of fields: "engineering OR hardware OR robotics OR science", and "medicine OR law OR finance OR security".',
} as const;
export type XPart = keyof typeof X_SEARCHES;
export const xPrompt = (day: string, part: XPart = 'launches') => `${ASK(day, nextDay(day))} ${X_SEARCHES[part]} ${ANSWER}`;

const nextDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** One Grok run: one search part for one day (UTC). */
export interface XSlice {
  day: string;
  part: XPart;
}
export const sliceId = (s: XSlice) => `${s.day} ${s.part}`;

/** The runs a scan makes, newest day first: every part for every day from `from` through `to`, except the runs in `done`. */
export function xSlices(from: string, to: string, done: Iterable<string> = []): XSlice[] {
  const skip = new Set(done);
  const out: XSlice[] = [];
  for (let day = to; day >= from; day = new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10))
    for (const part of Object.keys(X_SEARCHES) as XPart[]) if (!skip.has(sliceId({ day, part }))) out.push({ day, part });
  return out;
}

/** Runs `fn` over `items`, at most `n` at a time, and starts no new item after `stopAt` (a time in ms). */
async function pool<T, R>(items: T[], n: number, stopAt: number, fn: (item: T) => Promise<R>): Promise<(PromiseSettledResult<R> | undefined)[]> {
  const out: (PromiseSettledResult<R> | undefined)[] = new Array(items.length).fill(undefined);
  let next = 0;
  const worker = async () => {
    while (next < items.length && Date.now() < stopAt) {
      const i = next++;
      out[i] = await fn(items[i]).then(
        (value) => ({ status: 'fulfilled', value }) as const,
        (reason) => ({ status: 'rejected', reason }) as const,
      );
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}

const flat = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** The non-X links written in a post's text. */
export const postLinks = (text: string) =>
  [...new Set((text.match(/https?:\/\/[^\s<>"')\]]+/g) ?? []).map((u) => u.replace(/[.,;:!?]+$/, '')))].filter(projectLink);

/** The top-level JSON objects in a string, in order, skipping text that does not parse. */
export function jsonObjects(s: string): unknown[] {
  const out: unknown[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = depth > 0;
    else if (c === '{') {
      if (depth++ === 0) start = i;
    } else if (c === '}' && depth > 0 && --depth === 0) {
      try {
        out.push(JSON.parse(s.slice(start, i + 1)));
      } catch {
        // not JSON after all, so it is skipped
      }
    }
  }
  return out;
}

const hasPost = (l: XLaunch) => typeof l?.name === 'string' && !!l.name.trim() &&
  !/^(?:pending|placeholder|tbd|unknown|n\/a)$/i.test(l.name.trim()) &&
  typeof l.post_url === 'string' && /^https:\/\/(?:x|twitter)\.com\/\w+\/status\/\d+(?:[/?#]\S*)?$/.test(l.post_url);

function reportedError(d: Record<string, unknown>) {
  return (d.is_error !== undefined && d.is_error !== false) || (d.isError !== undefined && d.isError !== false) ||
    (d.subtype !== undefined && d.subtype !== 'success') || d.success === false || d.ok === false ||
    Boolean(d.error || d.structuredOutputError) ||
    (d.errors != null && (!Array.isArray(d.errors) || d.errors.length > 0)) ||
    [d.stopReason, d.stop_reason, d.status].some(s => s != null &&
      (typeof s !== 'string' || /error|fail|abort|cancel|truncat|incomplete|timeout|max[_ -]?(tokens|turns)|length|content_filter/i.test(s)));
}

/** Grok writes `{"launches":[]}` before its searches and its answer after the last one. When one model call wrote all
 * of it, Grok's own parser stops at the second object and reports an error, although the run ended normally. That
 * rejected 13 finished answers from 2026-12-22 to 2026-12-30, and the scan paid for the same searches again.
 * The last object is the answer. Every other error, and text that is not whole answers only, stays an error. */
function lastOfSeveral(d: Record<string, unknown>): unknown {
  const said = d.structuredOutputError;
  if (d.structuredOutput !== null || d.subtype !== 'error_max_structured_output_retries' || d.stopReason !== 'end_turn' ||
      typeof said !== 'string' || !said.startsWith('model output was not valid JSON: trailing characters') ||
      !Array.isArray(d.errors) || d.errors.some((e) => e !== said) || typeof d.text !== 'string' ||
      reportedError({ ...d, subtype: 'success', is_error: false, errors: [], structuredOutputError: undefined })) return;
  try {
    const answers = JSON.parse(`[${d.text.replace(/\}\s*\{/g, '},{')}]`) as ({ launches?: unknown } | null)[];
    if (answers.length > 1 && answers.every((a) => Array.isArray(a?.launches))) return answers.at(-1);
  } catch {
    // a broken answer among them, so the search stays due
  }
}

/** A zero exit code can still carry a provider error. Only a complete answer can retire a search.
 * Older CLI versions sometimes supplied the answer in text alone. An explicit structured result wins. */
function coverageError(stdout: string): string | undefined {
  const invalid = 'invalid Grok answer';
  try {
    const d = JSON.parse(stdout);
    if (!d || typeof d !== 'object' || Array.isArray(d)) return invalid;
    if (d.text !== undefined && typeof d.text !== 'string') return invalid;
    if (d.type !== undefined && d.type !== 'result') return invalid;
    const last = lastOfSeveral(d) as { launches?: unknown } | undefined;
    if (!last && reportedError(d)) return 'Grok reported an error';
    const answer = last ?? (Object.hasOwn(d, 'structuredOutput') ? d.structuredOutput : JSON.parse(d.text));
    if (!Array.isArray(answer?.launches) || reportedError(answer)) return invalid;
    for (const l of answer.launches) {
      if (!hasPost(l) || typeof l.date !== 'string' || !l.date.trim() ||
          !Array.isArray(l.links) || !l.links.every((s: unknown) => typeof s === 'string') ||
          (l.org !== undefined && typeof l.org !== 'string') ||
          (l.summary !== undefined && typeof l.summary !== 'string') ||
          (l.likes !== undefined && !Number.isInteger(l.likes))) return invalid;
    }
  } catch {
    return invalid;
  }
}

/** On 2026-11-23 Grok wrote several answers in the text, sometimes followed by a broken one.
 * Keep links from earlier attempts even on failure. Each lead still needs independent verification. */
export function xLaunches(stdout: string): XLaunch[] {
  const byPost = new Map<string, XLaunch>();
  for (const d of jsonObjects(stdout) as { structuredOutput?: unknown; text?: unknown }[]) {
    const text = typeof d.text === 'string' ? d.text : '';
    const answers = [d.structuredOutput, ...jsonObjects(text)] as ({ launches?: XLaunch[] } | undefined)[];
    for (const a of answers) for (const l of Array.isArray(a?.launches) ? a.launches : []) {
      if (!hasPost(l)) continue;
      const id = l.post_url + ' ' + key(l.name);
      const previous = byPost.get(id);
      const links = (Array.isArray(l.links) ? l.links : []).filter(projectLink);
      byPost.set(id, {
        ...previous,
        name: l.name,
        post_url: l.post_url,
        links: [...new Set([...(previous?.links ?? []), ...links])],
        date: typeof l.date === 'string' && l.date ? l.date : (previous?.date ?? ''),
        ...(typeof l.org === 'string' && l.org ? { org: l.org } : {}),
        ...(typeof l.summary === 'string' && l.summary ? { summary: l.summary } : {}),
        ...(Number.isInteger(l.likes) ? { likes: l.likes } : {}),
      });
    }
  }
  return [...byPost.values()];
}

// Only project links can support a lead. A provider's search answer is never the evidence.
export async function verifiedLaunchLinks(r: Pick<Reader, 'text'>, launch: XLaunch): Promise<string[]> {
  const name = flat(launch.name);
  if (name.length < 3) return [];
  const links = [...new Set(launch.links.filter(projectLink))].slice(0, 5);
  const live: string[] = [];
  for (const url of links) {
    try {
      const page = await r.text(url, { timeout: 20_000, redirect: 'error' });
      if (flat(visibleText(page)).includes(name)) live.push(url);
    } catch {
      // An unavailable page gives no evidence for this lead. Check its other sources.
    }
  }
  return live;
}

// Each Grok run gets 10 minutes. In a test on 2026-11-23, 16 runs for one part and one day took 31 s to 421 s
// (median about 200 s). Three hit the 420 s limit set then, and two of them were the four-search part, now split.
// Four run at a time, and no run starts in the last 13 minutes of the reader's 40, which leaves time for the
// project link checks. Runs that never start count as failures and are made by the next scan.
const RUN_SECONDS = 600;
const AT_ONCE = 4;
export const X_SECONDS = 2400;
const DONE = 'xSlices';
// The daily job's Grok wrapper exits with this code when Grok itself finished and the wrapper doubts the answer.
const DOUBTED = 65;

/** Why a Grok run failed, in a few words: the error of a killed run quotes the whole prompt. */
const why = (e: unknown) => {
  const x = e as { killed?: boolean; signal?: string; stderr?: string; message?: string } | undefined;
  if (x?.killed || x?.signal === 'SIGTERM') return `no answer in ${RUN_SECONDS} s`;
  const text = String(x?.stderr || x?.message || e).replace(/^Command failed:[^\n]*\n?/, '')
    // Grok prints this notice first on every run here. It is about other tools' hook files and never the reason.
    .replace(/^Hooks loaded with \d+ errors?\..*$/gm, '').trim();
  const said = text.match(/"message":\s*"([^"]+)"/)?.[1];
  return (said ?? text.split('\n').find(Boolean) ?? 'Grok failed').slice(0, 100);
};

export async function xGrok(r: Reader) {
  const bin = process.env.GROK_BIN ?? join(homedir(), '.grok', 'bin', 'grok');
  if (!existsSync(bin)) {
    r.note('Grok Build is not installed here, so X was not searched');
    return;
  }
  return scanX(r, async ({ day, part }) => {
    // an empty folder, so Grok has no project files or rules to read
    const dir = mkdtempSync(join(tmpdir(), 'grok-x-'));
    try {
      const { stdout } = await run(
        bin,
        [
          '-p',
          xPrompt(day, part),
          // search only: no shell, no file tools, no subagents
          '--disallowed-tools',
          'run_terminal_cmd,write,search_replace,read_file,grep,list_dir,Agent',
          '--max-turns',
          '10',
          '--output-format',
          'json',
          '--json-schema',
          JSON.stringify(SCHEMA),
          '--no-auto-update',
          '--cwd',
          dir,
        ],
        { cwd: dir, signal: r.signal, timeout: RUN_SECONDS * 1000, maxBuffer: 32 * 1024 * 1024 },
      );
      return stdout;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

export async function scanX(r: Reader, ask: (slice: XSlice) => Promise<string>) {
  const started = Date.now();
  // Only finished days (UTC) are searched, so a launch is found the day after its post. Runs an earlier scan
  // finished are skipped, so a scan after a failure makes only the runs that failed. The oldest day goes first,
  // since it leaves the window next.
  const done = new Set((seen[DONE] ?? []).filter((id) => id.slice(0, 10) >= FROM));
  const slices = xSlices(FROM, new Date(Date.parse(`${TODAY}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10), done).reverse();
  const timing: string[] = [];
  const got = await pool(slices, AT_ONCE, started + (X_SECONDS - RUN_SECONDS - 180) * 1000, async (s) => {
    const t0 = Date.now();
    try {
      const stdout = await ask(s);
      return { launches: xLaunches(stdout), error: coverageError(stdout) };
    } catch (e) {
      // execFile rejects a nonzero exit, but its stdout may include an earlier valid answer.
      const { stdout, code } = (e ?? {}) as { stdout?: unknown; code?: unknown };
      if (typeof stdout !== 'string' || !stdout) throw e;
      return { launches: xLaunches(stdout), error: code === DOUBTED ? coverageError(stdout) : why(e) };
    } finally {
      timing.push(`${sliceId(s)} ${Math.round((Date.now() - t0) / 1000)} s`);
    }
  });
  const failed: string[] = [];
  got.forEach((g, i) => {
    const id = sliceId(slices[i]);
    if (!g) failed.push(`${id}: not started in time`);
    else if (g.status === 'rejected') failed.push(`${id}: ${why(g.reason)}`);
    else if (g.value.error !== undefined) failed.push(`${id}: ${g.value.error}`);
    else done.add(id);
  });
  // a finished run is kept even when another run fails, so the next scan does not repeat it
  seen[DONE] = [...done].sort();
  if (timing.length) r.note(`Grok runs: ${timing.join(', ')}`);
  for (const f of failed) r.note(`failed ${f}`);

  const seenNames = new Map<string, XLaunch>();
  for (const g of got)
    if (g?.status === 'fulfilled')
      for (const l of g.value.launches) {
        const had = seenNames.get(key(l.name));
        if (had) had.links = [...new Set([...had.links, ...l.links])];
        else seenNames.set(key(l.name), l);
      }
  const launches = [...seenNames.values()];
  r.read(launches.length);
  for (const l of launches) {
    // the almanac never uses Artificial Analysis data, so its own benchmarks are not candidates
    if (/artificial\s*analysis|artificialanalysis\.ai/i.test(`${l.org ?? ''} ${l.links.join(' ')}`)) continue;
    const live = await verifiedLaunchLinks(r, l);
    if (!live.length) {
      r.note(`${l.name}: no independent link names this benchmark`);
      continue;
    }
    const repo = live.map((u) => githubRepo(u)).find(Boolean);
    const site = live.find((u) => !arxivId(u) && !githubRepo(u));
    const text = `${l.name} ${l.summary ?? ''}`;
    r.add(
      {
        key: key(l.name),
        name: l.name,
        title: (l.summary ?? l.name).slice(0, 160),
        url: site ?? live[0],
        org: l.org,
        arxiv: live.map((u) => arxivId(u)).find(Boolean),
        repo,
        introduced: true,
        stageA: 5,
        general: GENERAL.test(text),
        niche: NICHE.test(text),
      },
      { feed: 'X (via Grok)' },
    );
  }
  // a scan with a failed run is a failed scan, so the maintainer's job tries again, but the finds above still count
  if (slices.length && failed.length === slices.length) throw new Error(`every X search failed (${failed.length})`);
  if (failed.length) throw new Error(`${failed.length} of ${slices.length} X searches failed`);
}
