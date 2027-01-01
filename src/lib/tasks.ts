// Open tasks an outside contributor can pick up: gaps in data/ that one source can fill, and leaderboards that
// need an importer. The /contribute/ page lists them with a prefilled GitHub issue form for each, and
// scripts/tasks.ts prints them or turns some into "good first issue" issues.
//
// This file imports no data, so the page (through src/lib/data.ts) and a plain Node script (reading the JSON
// files) can both call `openTasks` with the same records.

import { pausedBoard, pausedURL } from './source-pauses.ts';
import { REPO } from './criteria.ts';
import { spaceLookup } from './hf-spaces.ts';
import { reviewedDiscoveryLookup, reviewedNamesake } from './reviewed-discoveries.ts';
import { reviewedLinkLookup } from './discovery-links.ts';
import { TASK_ACCESS, type Benchmark, type Model } from './types.ts';

export type TaskKind = 'leaderboard' | 'release' | 'level' | 'paper' | 'model-release' | 'review' | 'critique' | 'importer' | 'broken';

export interface Task {
  /** Stable across runs, "<kind>:<record id>", so an issue can name the task it tracks. */
  id: string;
  kind: TaskKind;
  /** The record's name, as the site shows it. */
  name: string;
  /** The almanac page the task is about. */
  page: string;
  /** One sentence on what's missing. */
  detail: string;
  /** A prefilled GitHub issue form, or for code tasks the guide to start from. */
  action: string;
  /** A second link: the leaderboard, the importer file or the paper. */
  extra?: { label: string; url: string };
  /** For a pull request: the file and the field to change. */
  file: string;
  field?: string;
  /** Higher first: how many labs report the benchmark, or how many scores a model has. */
  rank: number;
}

export interface TaskGroup {
  kind: TaskKind;
  /** A sentence with the count, used as the section heading. */
  title: string;
  /** A few words for the list of kinds at the top of the page. */
  short: string;
  /** What to do, in one or two sentences. */
  how: string;
  /** The label of each task's main link. */
  verb: string;
  /** The start of an issue title, before the record's name ("Add the release date of"). */
  ask: string;
  /** Code tasks are pull requests. The rest are issue forms. */
  code: boolean;
  tasks: Task[];
}

/** A benchmark the discovery job found that isn't cataloged yet (data/discovered.json). */
export interface Find {
  key: string;
  name: string;
  title: string;
  url: string;
  decision: string;
  feeds: string[];
  org?: string;
  site?: string;
  dataset?: string;
  introduced?: boolean;
  curated?: { source: string; url: string }[];
  registries?: { source: string; url?: string }[];
  arxiv?: string;
  repo?: string;
  sameNameAs?: string;
}

/** A write-up that may criticize a cataloged benchmark (data/discovered-audits.json). */
export interface AuditFind {
  key: string;
  title: string;
  url: string;
  benchmarks: string[];
}

export interface TaskBoard {
  url?: string;
  feed?: string;
  retrieved?: string | null;
  static?: 'paper';
  sources?: Record<string, unknown>;
  local?: true;
  failed?: { date: string; error: string };
}

export interface UnreadBoard {
  since: string;
  date: string;
  error: string;
}

export interface BrokenBoard {
  date: string;
  error: string;
  since?: string;
  never?: true;
  local?: true;
}

export interface TaskInput {
  /** The public site, for the page links in prefilled forms. */
  site: string;
  benchmarks: Benchmark[];
  models: Model[];
  /** Launch posts and system cards: which lab named which benchmark. */
  docs: { lab: string; results: { benchmark: string }[] }[];
  /** The boards scripts/sync-leaderboards.ts reads, by benchmark id. */
  boards: Record<string, TaskBoard>;
  /** Importers that have failed every read so far (data/scores/leaderboards.json `unread`). */
  unread?: Record<string, UnreadBoard>;
  /** Date of the latest sync recorded on data/scores/leaderboards.json. */
  boardsRetrieved?: string | null;
  /** Benchmarks with Epoch AI runs. */
  epoch: Set<string>;
  /** Models with a page of their own. */
  modelPages: Set<string>;
  /** Scores per model, to put well-known models first. */
  modelScores: Map<string, number>;
  /** The difficulty levels' names, easiest first. */
  levels: string[];
  finds: Find[];
  /** A rejected URL can disambiguate a reviewed Space or block a shared link. */
  rejected: (string | { name: string; url?: string | null })[];
  audits: AuditFind[];
}

const GUIDE = `${REPO}/blob/main/.github/CONTRIBUTING.md#add-a-leaderboard-importer`;
const form = (template: string, fields: Record<string, string>) => `${REPO}/issues/new?${new URLSearchParams({ template, ...fields })}`;
const isPublic = (b: Benchmark) => TASK_ACCESS[b.access ?? 'unknown'].group === 'public';
/** A difficulty level describes who could do a test's tasks. It doesn't fit safety evaluations, indexes or votes. */
const levelFits = (b: Benchmark) =>
  b.category !== 'safety-alignment' && b.category !== 'other' && b.scoring !== 'preference' && b.scoring !== 'head-to-head' && !/\bindex\b/i.test(b.name);
/** Artificial Analysis allows only its index numbers, which its API importer reads, so its other boards never get importers. */
const NO_IMPORT = /artificialanalysis\.ai|huggingface\.co\/spaces\/ArtificialAnalysis\//i;

/** Keep the display name key shared by the New page, the task list and the health report. */
export const nameKey = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/\+/g, 'plus')
    .replace(/(\d)\.0\b/g, '$1')
    .replace(/\b(benchmark|the)\b/g, '')
    .replace(/[^a-z0-9]/g, '');

// A label such as "אדם או AI?" reduces to just "ai". Keep its other letters when
// the legacy name key has fewer than three characters. Model discovery uses nameKey directly.
function discoveryNameKey(label: string) {
  const key = nameKey(label);
  if (key.length >= 3 || !/[^\x00-\x7f]/.test(label)) return key;
  const text = label.normalize('NFC').toLowerCase();
  return /[\p{L}\p{N}]/u.test(text.replace(/[a-z0-9]/g, '')) ? text.replace(/[^\p{L}\p{M}\p{N}]/gu, '') : key;
}

// /new/, the contribution tasks and the health report read the same saved findings.
// A paper, repository or evidence URL can describe several tasks or editions.
export function discoveryQueue<T extends Find>(finds: T[], benchmarks: Benchmark[], rejected: TaskInput['rejected']) {
  const ids = new Map<string, string[]>();
  for (const b of benchmarks) {
    for (const name of [b.name, ...(b.aliases ?? [])]) {
      const key = discoveryNameKey(name);
      ids.set(key, [...(ids.get(key) ?? []), b.id]);
    }
  }
  const paperOf = (b?: Benchmark) => b?.links?.paper?.match(/(\d{4}\.\d{4,5})/)?.[1];
  const papers = new Set(benchmarks.map(paperOf).filter(Boolean));
  const records = new Map(benchmarks.map((b) => [b.id, b]));
  // A find saved as a namesake of one record can share its name with a third test. Its own paper or repository tells them apart.
  const repoOf = (u?: string | null) => u?.match(/github\.com\/([\w.-]+\/[\w.-]+)/i)?.[1].toLowerCase().replace(/\.git$/, '');
  const otherTest = (f: T, b?: Benchmark) =>
    !!(f.arxiv && paperOf(b) && f.arxiv !== paperOf(b)) || !!(repoOf(f.repo) && repoOf(b?.links?.repo) && repoOf(f.repo) !== repoOf(b?.links?.repo));
  const reviews = rejected.map((r) => typeof r === 'string' ? { name: r } : r);
  const left = new Set(reviews.map((r) => discoveryNameKey(r.name)));
  const knownSpace = spaceLookup(benchmarks, reviews);
  const knownLink = reviewedLinkLookup(benchmarks, reviews);
  const reviewed = reviewedDiscoveryLookup(benchmarks, reviews);
  const open = finds.filter((f) => {
    const key = discoveryNameKey(f.name);
    if (left.has(key) || (f.arxiv && papers.has(f.arxiv))) return false;
    // A known title can name two different tests. Recheck a changed or missing
    // namesake before matching the title to the unrelated record.
    const twin = reviewedNamesake(f);
    if (twin && f.sameNameAs !== twin) return true;
    if (ids.get(key)?.some((id) => id !== f.sameNameAs && !(f.sameNameAs && otherTest(f, records.get(id))))) return false;
    return !knownSpace(f) && !knownLink(f) && !reviewed(f);
  });
  return { ready: open.filter((f) => f.decision === 'catalog'), watch: open.filter((f) => f.decision === 'watch') };
}

const LOCAL_STALE_DAYS = 3;
const isStaticPaper = (b: TaskBoard) => b.static === 'paper' && !b.sources;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/**
 * The boards whose importer needs attention: recorded failures (`failed`), importers that have never read
 * (`unread`), local boards not read for at least 3 days, and non-static daily boards behind the last full sync.
 * Pure paper tables (`static: 'paper'` without live `sources`) only re-read about once a month, so they are
 * broken only when a read actually fails.
 */
export function brokenBoards(
  boards: TaskInput['boards'],
  unread?: TaskInput['unread'],
  boardsRetrieved?: string | null,
): Map<string, BrokenBoard> {
  const count = new Map<string, number>();
  for (const [id, b] of Object.entries(boards)) {
    if (b.retrieved && !b.local && !isStaticPaper(b) && !pausedBoard(b, id)) {
      count.set(b.retrieved, (count.get(b.retrieved) ?? 0) + 1);
    }
  }
  // the date most daily boards share is the last full sync. A partial run touches only a few boards.
  const full = [...count.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]?.[0] ?? '';
  const asOf = boardsRetrieved && (!full || boardsRetrieved > full) ? boardsRetrieved : full;
  const out = new Map<string, BrokenBoard>();
  for (const [id, b] of Object.entries(boards)) {
    if (pausedBoard(b, id)) continue;
    if (b.failed) {
      out.set(id, { date: b.failed.date, error: b.failed.error, ...(b.local ? { local: true as const } : {}) });
    } else if (b.local) {
      if (b.retrieved && asOf && daysBetween(b.retrieved, asOf) >= LOCAL_STALE_DAYS) {
        out.set(id, { date: b.retrieved, error: '', local: true });
      }
    } else if (isStaticPaper(b)) {
      continue;
    } else if (b.retrieved && full && b.retrieved < full) {
      out.set(id, { date: b.retrieved, error: '' });
    }
  }
  for (const [id, u] of Object.entries(unread ?? {})) {
    if (!out.has(id) && !boards[id]) {
      out.set(id, { date: u.date, error: u.error, since: u.since, never: true });
    }
  }
  return out;
}

export function openTasks(input: TaskInput): TaskGroup[] {
  const { site, benchmarks, models } = input;
  const benchPage = (b: Benchmark) => `${site}/benchmarks/${b.id}/`;
  const labsBy = new Map<string, Set<string>>();
  for (const d of input.docs) for (const r of d.results) (labsBy.get(r.benchmark) ?? labsBy.set(r.benchmark, new Set()).get(r.benchmark)!).add(d.lab);
  const nLabs = (id: string) => labsBy.get(id)?.size ?? 0;
  const read = (id: string) => !!input.boards[id] || input.epoch.has(id);
  const byRank = (a: Task, b: Task) => b.rank - a.rank || a.name.localeCompare(b.name);

  const bench = (kind: TaskKind, b: Benchmark, detail: string, action: string, field?: string, extra?: Task['extra']): Task => ({
    id: `${kind}:${b.id}`,
    kind,
    name: b.name,
    page: benchPage(b),
    detail,
    action,
    extra,
    file: 'data/benchmarks.json',
    field,
    rank: nLabs(b.id),
  });
  const correction = (b: Benchmark, what: string, wrong: string) =>
    form('correction.yml', { title: `Correction: ${what} of ${b.name}`, page: benchPage(b), wrong });

  // 1. public benchmarks two or more labs report, with only the labs' own scores: no leaderboard we read or link,
  // and no Epoch AI runs
  const leaderboard = benchmarks
    .filter((b) => isPublic(b) && nLabs(b.id) >= 2 && !b.links?.leaderboard && !read(b.id))
    .map((b) =>
      bench(
        'leaderboard',
        b,
        `${nLabs(b.id)} labs report it. Every score here is a lab's own.`,
        correction(b, 'leaderboard', `${b.name} has only the labs' own scores. A leaderboard that ranks it: `),
        'links.leaderboard',
      ),
    );

  // 2. benchmarks with no release date
  const release = benchmarks
    .filter((b) => !b.released)
    .map((b) => bench('release', b, 'No release date.', correction(b, 'release date', `${b.name} has no release date. It was released in YYYY-MM.`), 'released'));

  // 3. benchmarks with no difficulty level
  const levelList = input.levels.length > 1 ? `${input.levels.slice(0, -1).join(', ')} or ${input.levels.at(-1)}` : input.levels.join('');
  const level = benchmarks
    .filter((b) => !b.level && levelFits(b))
    .map((b) =>
      bench('level', b, 'No difficulty level.', correction(b, 'level', `${b.name} has no difficulty level. It should be ${levelList}, because `), 'level'),
    );

  // 4. public benchmarks with no paper or report linked. Contests such as AIME have none to find.
  const paper = benchmarks
    .filter((b) => isPublic(b) && !b.links?.paper && b.level !== 'competition')
    .map((b) => bench('paper', b, 'No paper or report linked.', correction(b, 'paper', `${b.name} has no paper or report linked. It is: `), 'links.paper'));

  // 5. models with no release date
  const modelRelease = models
    .filter((m) => !m.released)
    .map((m): Task => {
      const page = input.modelPages.has(m.id) ? `${site}/models/${m.id}/` : `${site}/models/`;
      return {
        id: `model-release:${m.id}`,
        kind: 'model-release',
        name: m.name,
        page,
        detail: 'No release date.',
        action: form('correction.yml', { title: `Correction: release date of ${m.name}`, page, wrong: `${m.name} has no release date. It was released on YYYY-MM-DD.` }),
        file: 'data/models.json',
        field: 'released',
        rank: input.modelScores.get(m.id) ?? 0,
      };
    });

  // 6. finds the discovery job ranks worth cataloging, still waiting for review
  const review = discoveryQueue(input.finds, benchmarks, input.rejected).ready
    .map(
      (f): Task => ({
        id: `review:${f.key}`,
        kind: 'review',
        name: f.name.replace(/\$/g, ''),
        page: `${site}/new/`,
        detail: f.title,
        action: form('benchmark.yml', {
          title: `Benchmark: ${f.name.replace(/\$/g, '')}`,
          name: f.name.replace(/\$/g, ''),
          paper: f.arxiv ? `https://arxiv.org/abs/${f.arxiv}` : f.url,
          ...(f.repo ? { code: f.repo } : {}),
          evidence: 'Links that show it passes one of the four tests: ',
        }),
        extra: { label: 'Source', url: f.url },
        file: 'data/benchmarks.json',
        rank: f.feeds.length,
      }),
    );

  // 7. write-ups that may criticize a cataloged benchmark, not yet logged as audits
  const nameOf = new Map(benchmarks.map((b) => [b.id, b.name]));
  const critique = input.audits
    .filter((a) => a.benchmarks.some((id) => nameOf.has(id)))
    .map((a): Task => {
      const names = a.benchmarks.map((id) => nameOf.get(id)).filter((n): n is string => !!n);
      return {
        id: `critique:${a.key}`,
        kind: 'critique',
        name: names.join(', '),
        page: `${site}/benchmarks/${a.benchmarks.find((id) => nameOf.has(id))}/`,
        detail: a.title,
        action: form('critique.yml', { title: `Critique: ${names[0]}`, benchmark: names.join(', '), sources: a.url, problem: 'What the write-up found: ' }),
        extra: { label: 'Write-up', url: a.url },
        file: 'data/audits.json',
        rank: 0,
      };
    });

  // 8. official leaderboards we link but don't read yet
  const importer = benchmarks
    .filter((b) => b.links?.leaderboard && !pausedURL(b.links.leaderboard) && !NO_IMPORT.test(b.links.leaderboard) && !read(b.id) && !input.unread?.[b.id])
    .map((b) => ({
      ...bench('importer', b, nLabs(b.id) ? `${nLabs(b.id)} ${nLabs(b.id) === 1 ? 'lab reports' : 'labs report'} it. We link its leaderboard but don't read it.` : 'We link its leaderboard but don\'t read it.', GUIDE, undefined, { label: 'Leaderboard', url: b.links!.leaderboard! }),
      file: `scripts/leaderboards/${b.id}.ts`,
    }));

  // 9. importers whose last run failed
  const benchById = new Map(benchmarks.map((b) => [b.id, b]));
  const broken = [...brokenBoards(input.boards, input.unread, input.boardsRetrieved).entries()]
    .filter(([id]) => benchById.has(id))
    .map(([id, f]) => {
      const b = benchById.get(id)!;
      const file = `scripts/leaderboards/${id}.ts`;
      const err = f.error.replace(/[.\s]+$/, '');
      const since = f.never
        ? err
          ? `It has never read the board (failing since ${f.since ?? f.date}): ${err}.`
          : `It has never read the board (failing since ${f.since ?? f.date}).`
        : f.error
          ? `It failed on ${f.date}: ${err}.`
          : f.local
            ? `Only a maintainer's computer can read it, and its last good read was ${f.date}.`
            : `Its last good read was ${f.date}.`;
      return {
        ...bench('broken', b, since, form('bug.yml', { title: `Bug: the ${b.name} importer fails`, page: benchPage(b), what: `The importer ${file} fails. ${since}` }), undefined, { label: 'Importer', url: `${REPO}/blob/main/${file}` }),
        file,
      };
    });

  const n = (k: number, one: string, many: string) => `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`;
  const groups: TaskGroup[] = [
    { kind: 'leaderboard', ask: 'Find a leaderboard for', short: 'Only labs\' own scores', title: `${n(leaderboard.length, 'public benchmark that two or more labs report has', 'public benchmarks that two or more labs report have')} no independent scores here yet`, how: 'Every score we have for these comes from the labs themselves. If a leaderboard or an outside group ranks models on one, send the link.', verb: 'Send the link', code: false, tasks: leaderboard },
    { kind: 'release', ask: 'Add the release date of', short: 'Benchmarks with no release date', title: `${n(release.length, 'benchmark has', 'benchmarks have')} no release date`, how: 'The month its paper, repository or launch post first appeared. Give the link you dated it from.', verb: 'Add the date', code: false, tasks: release },
    { kind: 'level', ask: 'Add a difficulty level for', short: 'Benchmarks with no level', title: `${n(level.length, 'benchmark has', 'benchmarks have')} no difficulty level`, how: 'Who could solve its tasks, from most adults to researchers on open problems. The levels are explained on the About page.', verb: 'Suggest a level', code: false, tasks: level },
    { kind: 'paper', ask: 'Find the paper for', short: 'No paper linked', title: `${n(paper.length, 'public benchmark has', 'public benchmarks have')} no paper or report linked`, how: 'The paper, technical report or launch post that introduced it. Some have none, and that is worth knowing too.', verb: 'Add the paper', code: false, tasks: paper },
    { kind: 'model-release', ask: 'Add the release date of', short: 'Models with no release date', title: `${n(modelRelease.length, 'model has', 'models have')} no release date`, how: 'The day its lab released it, from the launch post, model card or API changelog.', verb: 'Add the date', code: false, tasks: modelRelease },
    { kind: 'review', ask: 'Review', short: 'Finds waiting for review', title: `${n(review.length, 'new benchmark waits', 'new benchmarks wait')} for review`, how: 'Our daily scan ranked these worth cataloging. A benchmark gets in when it passes one of four tests, so evidence that a lab reports it or a leaderboard runs it settles it.', verb: 'Send the evidence', code: false, tasks: review },
    { kind: 'critique', ask: 'Check a critique of', short: 'Possible critiques', title: `${n(critique.length, 'write-up may criticize', 'write-ups may criticize')} a benchmark we catalog`, how: 'Our scan flagged these. If one documents a real problem, such as leaked answers or a broken grader, log it as a critique.', verb: 'Log the critique', code: false, tasks: critique },
    { kind: 'importer', ask: 'Write an importer for', short: 'Leaderboards to read', title: `${n(importer.length, 'official leaderboard we link isn\'t', 'official leaderboards we link aren\'t')} read yet`, how: 'Each needs a short importer that reads the board\'s published data. Check the board\'s terms first.', verb: 'Write the importer', code: true, tasks: importer },
    { kind: 'broken', ask: 'Fix the importer for', short: 'Broken importers', title: `${n(broken.length, 'importer has', 'importers have')} stopped working`, how: 'The board keeps its last scores until the importer is fixed. Most breaks are a moved file or a changed page.', verb: 'Report it', code: true, tasks: broken },
  ];
  for (const g of groups) g.tasks.sort(byRank);
  return groups.filter((g) => g.tasks.length);
}

/** The page's headline: the most-reported benchmark with only the labs' own scores, as a finding. */
export function headline(groups: TaskGroup[]): string {
  const top = groups.find((g) => g.kind === 'leaderboard')?.tasks[0];
  if (top) return `${top.rank} labs report ${top.name}, and we have no independent scores for it yet`;
  const big = [...groups].sort((a, b) => b.tasks.length - a.tasks.length)[0];
  return big ? big.title : 'Nothing is waiting right now';
}

/** The issue a task becomes on GitHub. The hidden marker lets a rerun find it again. */
export function issueOf(t: Task, g: TaskGroup): { title: string; body: string; labels: string[] } {
  const marker = `<!-- almanac-task: ${t.id} -->`;
  const lines = [
    marker,
    `**${t.name}**: ${t.detail}`,
    '',
    `Page: ${t.page}`,
    ...(t.extra ? [`${t.extra.label}: ${t.extra.url}`] : []),
    '',
    '### How to help',
    '',
    g.how,
    '',
  ];
  if (g.code) {
    lines.push(`Open a pull request that ${g.kind === 'broken' ? 'fixes' : 'adds'} \`${t.file}\`. Start from the importer guide: ${GUIDE}`);
    lines.push('', 'Test it with `node scripts/sync-leaderboards.ts --only ' + t.id.split(':')[1] + ' --dry`.');
  } else {
    lines.push(
      `Either comment here with the value and a source, or open a pull request that sets \`${t.field ?? 'the record'}\` on the record with id \`${t.id.split(':').slice(1).join(':')}\` in \`${t.file}\`. Run \`npm run check\` before you push.`,
    );
  }
  return {
    title: `${g.ask} ${t.name}`,
    body: lines.join('\n'),
    labels: ['good first issue', g.code ? 'importer' : 'data'],
  };
}
