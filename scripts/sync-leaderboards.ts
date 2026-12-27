// Reads every official leaderboard importer in scripts/leaderboards/ and writes the leaderboard store:
// data/scores/leaderboards.json and the rows files in data/scores/rows/ (scripts/lib/scores.ts). Model names map to data/models.json through the shared resolver plus each
// importer's own aliases. Entries the resolver cannot place (fine-tunes, agent systems, products, older models)
// go to `others` under the board's own name, so a benchmark page can still show the whole board. Only `rows`
// count toward leaders and lab credit. In `rows` the date is the model's release (so charts line up with Epoch);
// in `others`, which have no model record, it is the date the board gives, if any. A board that fails keeps its last rows, so one broken site never empties
// the data.
//
// usage: node scripts/sync-leaderboards.ts [--only id,id | --local] [--dry] [--allow-drop] [--parts-only] [--rematch]
// --local reads only the boards GitHub's runners can't reach (scripts/lib/local-boards.ts). On GitHub (GITHUB_ACTIONS
// set) a full sync skips them and keeps their last rows, and a maintainer's computer reads them with --local.
// --rematch reads no board either: it matches each board's stored unlisted entries again, so a model or alias added
// to data/models.json (or to an importer) takes effect without fetching anything.
// With --dry and SYNC_DUMP=<file>, each board's full rows, others and harness declarations are appended to that
// file as one JSON line, so a change to an importer can be compared with the rows it gave before.
import { refreshBoardTables } from './lib/board-tables.ts';
import { mkdirSync, readdirSync, readFileSync, existsSync, writeFileSync, appendFileSync } from 'node:fs';
import { begin, observe, review, type Flag } from './lib/feed-fields.ts';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, dataPath, readJson, today, bodyHooks } from './lib/util.ts';
import { ROWS_DIR, readScores, shardOf, updateScoreSections, writeScores } from './lib/scores.ts';
import { intervalValue, scoreValues, validCachedInputRaw, validCalendarDay, validPriceDate } from './lib/score-precision.ts';
import { checkBoardIdentities, checkRetainedParticipants, checkRetainedRuns } from './lib/board-identities.ts';
import { pausedBoard } from '../src/lib/source-pauses.ts';
import { LOCAL_BOARDS } from './lib/local-boards.ts';
import { withoutNonModels } from './lib/not-models.ts';
import { exactModelResolver, makeResolver, rematchedParticipants, type CatalogModel } from './lib/models.ts';
import type { BoardPart, BoardSource, Leaderboard, LeaderboardRow } from './leaderboards/types.ts';

// a board's parts as stored: each declared part the rows actually score, written out in full
function partsOf(board: Leaderboard, rows: Row[]): Record<string, BoardPart> | undefined {
  const scored = new Set(rows.flatMap((r) => Object.keys(r[8] ?? {})));
  const out = Object.entries(board.parts ?? {})
    .filter(([k]) => scored.has(k))
    .map(([k, p]): [string, BoardPart] => [k, typeof p === 'string' ? { name: p } : p]);
  const missing = Object.keys(board.parts ?? {}).filter((k) => !scored.has(k));
  if (missing.length) console.log(`    ${board.benchmark}: parts no row scores: ${missing.join(', ')}`);
  return out.length ? Object.fromEntries(out) : undefined;
}

// benchmark, model, setting, harness, score, date, cost (US dollars per task), tokens (output tokens per task),
// metrics (other numbers the board reports, such as latency) when it has any, and info (facts about the entry:
// who submitted it, the board's verified mark, a blend's models, the board's own date, a link to the run, trials
// and interval, the model's weights and size) when it has any. A row with info but no metrics has null metrics.
type Metrics = Record<string, number>;
interface Info {
  submitter?: string;
  agentOrg?: string;
  verified?: boolean;
  /** Model ids, or "~" and the board's name for a model we don't track. */
  models?: string[];
  /** The board's own date for the run, when the row's date column holds the model's release instead. */
  run?: string;
  /** The board's release date for the model, distinct from the date of the run. */
  reportedRelease?: string;
  /** The day the publisher created the leaderboard entry, independent of the evaluation and model release. */
  sourceCreated?: string;
  /** The publisher's as-of date for the input and output list prices, independent of release and run dates. */
  priceAsOf?: string;
  /** Miðeind price.cached_input as published. Its billing unit is unspecified. */
  cachedInputRaw?: number;
  link?: string;
  trials?: number;
  low?: number;
  high?: number;
  open?: boolean;
  license?: string;
  params?: number;
  /** The key of the other source the run came from (Leaderboard.sources), for a board that adds one. */
  source?: string;
}
type Row = [string, string, string | null, string | null, number, string | null, number | null, number | null, (Metrics | null)?, Info?];
const COLUMNS = ['benchmark', 'model', 'setting', 'harness', 'score', 'date', 'cost', 'tokens', 'metrics', 'info'];
// the same columns, with the board's own name for the entry in place of a model id
const OTHER_COLUMNS = ['benchmark', 'name', 'setting', 'harness', 'score', 'date', 'cost', 'tokens', 'metrics', 'info'];
interface Store {
  retrieved: string | null;
  boards: Record<string, { url: string; feed: string; terms: string; host?: string; headline?: string; static?: 'paper'; retrieved: string; rows: number; unmatched: string[]; chart?: Leaderboard['chart']; costPer?: 'run'; reference?: string[]; harnesses?: 'system'; showUnlistedHarness?: true; verified?: string; parts?: Record<string, BoardPart>; stats?: Leaderboard['stats']; measures?: Record<string, string>; sources?: Record<string, BoardSource>; local?: true; failed?: { date: string; error: string }; archived?: Leaderboard['archived'] }>;
  columns: string[];
  rows: Row[];
  otherColumns?: string[];
  others?: Row[];
  // importers that have never read their board, so there are no board facts to carry a `failed` record
  unread?: Record<string, { since: string; date: string; error: string }>;
}

const arg = (k: string) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : undefined;
};
// --parts-only reads no board: it only refreshes each board's declared parts and measure columns from its
// importer, so a new declaration shows without fetching anything
const partsOnly = process.argv.includes('--parts-only');
const rematch = process.argv.includes('--rematch');
const local = process.argv.includes('--local');
const requested = process.argv.includes('--only') ? (arg('--only') ?? '').split(',') : undefined;
if (requested && (local || requested.some(id => !id || id.startsWith('--'))))
  throw new Error('Use --only id,id or --local');
// A local run is a targeted update, including for offline rematches and metadata refreshes.
const scoped = local ? Object.keys(LOCAL_BOARDS) : requested;
const only = scoped ?? (partsOnly || rematch ? [] : undefined);
const dry = process.argv.includes('--dry');

const clean = (s: string | undefined) => s?.replace(/\s+/g, ' ').trim() || undefined;
/** A board's "2023-5-11" as "2023-05-11", so dates compare as text and pass the data checks. */
const FULL_DATE = /^\d{4}-\d\d-\d\d$/;
const day = (d: string | null | undefined) => d?.trim().replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/, (_, y, m, dd) => `${y}-${m.padStart(2, '0')}-${dd.padStart(2, '0')}`) ?? d;
const finite = (v: unknown, digits = 5) => (typeof v === 'number' && Number.isFinite(v) ? Number(v.toPrecision(digits)) : undefined);
/**
 * The facts a board gives about one entry beyond its score, or undefined when it gives none. `runDiffers` is true
 * for a matched row, whose date column holds the model's release, so the board's own date goes in `run`.
 */
function infoOf(r: LeaderboardRow, resolve: ReturnType<typeof makeResolver>, runDiffers: boolean, fixed: boolean): Info | undefined {
  const i: Info = {};
  if (r.reportedRelease !== undefined) {
    if (!validCalendarDay(r.reportedRelease)) throw new Error('Invalid reported model release for ' + r.model);
    i.reportedRelease = r.reportedRelease;
  }
  if (r.sourceCreated !== undefined) {
    if (!validCalendarDay(r.sourceCreated)) throw new Error('Invalid leaderboard entry date for ' + r.model);
    i.sourceCreated = r.sourceCreated;
  }
  if (clean(r.submitter)) i.submitter = clean(r.submitter);
  if (clean(r.agentOrg)) i.agentOrg = clean(r.agentOrg);
  if (typeof r.verified === 'boolean') i.verified = r.verified;
  const names = [...new Set((r.models ?? []).map(clean).filter((n): n is string => !!n))];
  if (names.length > 1) i.models = names.map((n) => resolve(n, r.date)?.id ?? `~${n}`);
  // a board can print a run date without a day ("2026-10"). info.run holds full dates only, so such a date is left out
  if ((runDiffers || r.reportedRelease) && r.date && FULL_DATE.test(r.date)) i.run = r.date;
  if (r.link && /^https?:\/\/\S+$/.test(r.link.trim())) i.link = r.link.trim();
  if ((finite(r.trials) ?? 0) > 0) i.trials = Math.round(r.trials!);
  // an interval holds the score and has some width: a board's 0 to 0 beside a score of 130, or a low equal to its
  // high, says nothing about uncertainty and drew as a broken range
  const low = intervalValue(r.low, fixed, r.preserveSourceNumbers);
  const high = intervalValue(r.high, fixed, r.preserveSourceNumbers);
  const score = intervalValue(r.score, fixed, r.preserveSourceNumbers);
  const tol = Math.abs(score ?? 0) * 1e-3 + 1e-9;
  if (low !== undefined && high !== undefined && low < high && (score === undefined || (low - tol <= score && score <= high + tol))) Object.assign(i, { low, high });
  if (typeof r.open === 'boolean') i.open = r.open;
  if (clean(r.license)) i.license = clean(r.license);
  if ((finite(r.params, 4) ?? 0) > 0) i.params = finite(r.params, 4);
  if (r.source) i.source = r.source;
  if (r.priceAsOf !== undefined) {
    if (!validPriceDate(r.priceAsOf, r.metrics)) throw new Error('Invalid list price date or missing rate for ' + r.model);
    i.priceAsOf = r.priceAsOf;
  }
  if (r.cachedInputRaw !== undefined) {
    if (!validCachedInputRaw(r.cachedInputRaw) || !i.priceAsOf)
      throw new Error('Invalid cached-input value or missing price date for ' + r.model);
    i.cachedInputRaw = r.cachedInputRaw;
  }
  return Object.keys(i).length ? i : undefined;
}

const outPath = dataPath('scores', 'leaderboards.json');
const store: Store = existsSync(outPath)
  ? (readScores() as unknown as Store)
  : { retrieved: null, boards: {}, columns: COLUMNS, rows: [] };
const benchmarks = new Set(readJson<{ id: string }[]>(dataPath('benchmarks.json')).map((b) => b.id));
// the field watch: every body an importer fetches is noted, and fields of a kind the rows don't store are flagged for
// review in data/scores/field-review.json. data/field-decisions.json holds the fields a person already reviewed.
bodyHooks.push(observe);
const tablesPath = dataPath('measure-tables.json');
let tablesInput: string | undefined, tablesOutput: string | undefined;
const fieldsPath = dataPath('scores', 'feed-fields.json');
const reviewPath = dataPath('scores', 'field-review.json');
const decisionsPath = dataPath('field-decisions.json');
const feedFields: Record<string, string[]> = existsSync(fieldsPath) ? readJson<{ boards: Record<string, string[]> }>(fieldsPath).boards : {};
const fieldReview: Record<string, Flag[]> = existsSync(reviewPath) ? readJson<{ boards: Record<string, Flag[]> }>(reviewPath).boards : {};
const decided: Record<string, Record<string, unknown>> = existsSync(decisionsPath) ? readJson<{ boards: Record<string, Record<string, unknown>> }>(decisionsPath).boards : {};
const models = readJson<CatalogModel[]>(dataPath('models.json'));
const released = new Map(models.map(m => [m.id, m.released]));
const exact = rematch ? exactModelResolver(models) : undefined;
// names that mean one model on one board only, from reviews that read the board's own page (data/board-aliases.json)
const boardAliases: Record<string, Record<string, string>> = existsSync(dataPath('board-aliases.json')) ? readJson<{ boards: Record<string, Record<string, string>> }>(dataPath('board-aliases.json')).boards : {};
const aliasesOf = (board: Leaderboard) => ({ ...(boardAliases[board.benchmark] ?? {}), ...(board.aliases ?? {}) });

// These speech boards supply complete Hugging Face repository names. A fork may
// share the filename of an original model. Retain the owner in both read paths.
function resolverFor(board: Leaderboard): ReturnType<typeof makeResolver> {
  if (board.aliasesOnly) {
    const aliases = new Map(Object.entries(aliasesOf(board)));
    return name => {
      const id = aliases.get(name);
      return id && released.has(id) ? { id } : null;
    };
  }
  if (board.benchmark !== 'hf-speech-bench' && !/^open-tts-leaderboard-1-(?:8|9|10|11)$/.test(board.benchmark)) return makeResolver(aliasesOf(board));
  const repo = exact ?? exactModelResolver(models);
  return name => name.includes('/') ? repo(name) ?? null : null;
}

// a board's measure columns as stored: each declared column the rows actually keep
function measuresOf(board: Leaderboard, rows: Row[]): Record<string, string> | undefined {
  const kept = new Set(rows.flatMap((r) => Object.keys(r[8] ?? {})));
  const out = Object.entries(board.measures ?? {}).filter(([k]) => kept.has(k));
  return out.length ? Object.fromEntries(out) : undefined;
}

// an interval bound or a spread describes another number, so it is never a measure of its own (BoardMeasures.astro
// skips the same keys)
const SPREAD = /^(low|high|lo|hi|lower|upper|ci\d*|ciLow|ciHigh|stderr|std|sd|se|var|variance|rankLow|rankHigh)$|^(low|high|lo|hi|lower|upper|ci\d*|stderr|std|sd|se|var|variance)[:_\s-]|(^|[_\s:-])(lo|hi|low|high|lower|upper|ci\d*|se|sd|std|stderr|var|variance)$|[a-zA-Z0-9](Lo|Hi|Low|High|Lower|Upper|Ci\d*|Se|Sd|Std|Stderr|Var|Variance|LowerBound|UpperBound)$/;

// Keep declared stats present in the rows. Parts have their own labels.
function statsOf(board: Leaderboard, rows: Row[], parts: Record<string, unknown> | undefined): Leaderboard['stats'] {
  const kept = new Set(rows.flatMap((r) => Object.keys(r[8] ?? {})));
  // AlphaEval's fixed tables name each interval endpoint and its unit.
  // Preserve those labels without making the endpoints separate rankings.
  const labels = board.static === 'paper' && !board.sources && board.preserveSpreadLabels === true;
  const out = Object.entries(board.stats ?? {}).filter(([k, stat]) => {
    if (!kept.has(k) && k !== 'cost' && k !== 'tokens') return false;
    if (parts && k in parts) return false;
    if (labels || !SPREAD.test(k)) return true;
    // Keep a complete pair beside the observed percentage. Never rank either endpoint.
    if (board.preserveSpreadLabels === 'percentage-intervals' && !board.sources) {
      const key = /^(.*?)(?:Low|High)$/.exec(k)?.[1];
      if (!key || board.stats?.[key]?.unit !== '%' || !kept.has(key)) return false;
      return [key + 'Low', key + 'High'].every(bound =>
        kept.has(bound) && board.stats?.[bound]?.unit === '%' && !board.stats[bound].better);
    }
    // A live source can label a standard error only alongside the corresponding observation.
    if (board.preserveSpreadLabels !== 'standard-errors' || board.sources || stat.better) return false;
    return k === 'stderr' || (k.endsWith('Stderr') && kept.has(k.slice(0, -6)));
  });
  return out.length ? Object.fromEntries(out) : undefined;
}

// Each importer reads one board. Index its prior rows once, before any writes.
// Keep unlisted labels separate even when a label looks like a catalog ID.
type StoredBoard = { rows: Row[]; others: Row[] };
const selected = new Set<string>();
const observed = new Set<string>();
const replaced = new Map<string, StoredBoard>();
let byBoard: Map<string, StoredBoard> | undefined;
function previousRows(id: string): StoredBoard {
  if (!byBoard) {
    byBoard = new Map();
    for (const key of ['rows', 'others'] as const) {
      for (const row of store[key] ?? []) {
        let board = byBoard.get(row[0]);
        if (!board) byBoard.set(row[0], board = { rows: [], others: [] });
        board[key].push(row);
      }
    }
  }
  return byBoard.get(id) ?? { rows: [], others: [] };
}

function storedRows(id: string): Row[] {
  const { rows, others } = previousRows(id);
  return rows.concat(others);
}

/**
 * A row's setting: the board's own, else the one the name carried ("o3 (high)"). A setting that is part of the
 * model's name ("GLM-5.3 Prime") joins the board's, so "GLM-5.3 Prime" at max never reads as GLM-5.3 at max.
 */
function settingOf(own: string | null | undefined, hit: { setting?: string; variant?: true }): string | null {
  if (hit.variant && hit.setting && own && own !== hit.setting) return `${hit.setting}, ${own}`;
  return own ?? hit.setting ?? null;
}

// --rematch: one board's stored unlisted entries that now resolve move to its rows, the way a fresh read would put
// them: the model's release in the date column and the board's own date in info.run
let rematched = 0;
function rematchBoard(board: Leaderboard) {
  const resolve = resolverFor(board);
  const moved: Row[] = [];
  const left: Row[] = [];
  const previous = previousRows(board.benchmark);
  for (const o of previous.others) {
    const hit = resolve(o[1], o[5] ?? undefined);
    if (!hit) {
      left.push(o);
      continue;
    }
    const [, , setting, harness, score, date, cost, tokens, metrics, info] = o;
    const i: Info = { ...(info ?? {}), ...(date && !info?.reportedRelease && FULL_DATE.test(date) ? { run: date } : {}) };
    if (i.models?.includes('~' + o[1])) {
      const alias = boardAliases[board.benchmark]?.[o[1]];
      const identity = alias && released.has(alias) ? { id: alias } : exact?.(o[1]);
      const team = rematchedParticipants(i.models, o[1], hit.id, released);
      // A fuzzy match or conflicting run date cannot establish the same team.
      if (!team || !identity || identity.id !== hit.id || identity.setting || hit.setting ||
          (info?.run && info.run !== date) || (date && !FULL_DATE.test(date))) {
        left.push(o);
        continue;
      }
      i.models = team;
    }
    const extra = Object.keys(i).length ? [metrics ?? null, i] : metrics ? [metrics] : [];
    moved.push([board.benchmark, hit.id, settingOf(setting, hit), harness, score, released.get(hit.id) ?? date ?? null, cost ?? null, tokens ?? null, ...extra] as Row);
  }
  if (!moved.length) return;
  // A rematch uses stored data. Report a collision without recording a failed
  // source read or stopping rematches of other boards.
  try {
    checkBoardIdentities(previous, { rows: previous.rows.concat(moved), others: left });
  } catch (error) {
    console.log(`  Skipping rematch: ${(error as Error).message}`);
    return;
  }
  if (scoped) replaced.set(board.benchmark, { rows: previous.rows.concat(moved), others: left });
  rematched += moved.length;
  store.rows = store.rows.concat(moved);
  store.others = (store.others ?? []).filter((r) => r[0] !== board.benchmark).concat(left);
  const kept = store.boards[board.benchmark];
  kept.rows = previous.rows.length + moved.length;
  kept.unmatched = [...new Set(left.map((r) => r[1]))].sort();
  console.log(`  ${board.benchmark}: ${moved.length} unlisted entries now match (${[...new Set(moved.map((r) => r[1]))].join(', ')})`);
}

// A fixed source (a paper's results table) gains no models, so a full sync reads it once in each 30-day cycle, on a
// day set by its id so the reads spread across the month, or when 45 days have passed since its last read. Reading
// every paper on every run would cost an hour or more, since arXiv asks for 15 seconds between requests.
const dayNumber = (d: string) => Math.floor(Date.parse(d) / 86_400_000);
function readsStaticToday(id: string, retrieved: string | undefined): boolean {
  if (!retrieved) return true;
  const now = dayNumber(today());
  const age = now - dayNumber(retrieved);
  const slot = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 30;
  return age >= 45 || (age >= 1 && now % 30 === slot);
}

const dir = join(ROOT, 'scripts', 'leaderboards');
// Local boards are registered by file name. Skip unrelated modules before import so
// a dependency used only by a remote reader cannot break the maintainer's run.
const files = readdirSync(dir).filter(f => f.endsWith('.ts') && f !== 'types.ts' &&
  (!local || Object.hasOwn(LOCAL_BOARDS, f.slice(0, -3))));
let failed = 0;
const paused = new Set(Object.keys(store.boards).filter((id) => pausedBoard(store.boards[id], id)));
const seen = new Set<string>();
for (const f of files) {
  let board: Leaderboard | undefined;
  try {
    board = (await import(pathToFileURL(join(dir, f)).href)).default as Leaderboard | undefined;
  } catch (e) {
    // one importer that does not load must not stop the others
    console.log(`  ${f}: failed to load (${(e as Error).message})`);
    failed++;
    continue;
  }
  if (!board?.benchmark || typeof board.fetch !== 'function') {
    console.log(`  ${f}: has no default-exported Leaderboard`);
    failed++;
    continue;
  }
  seen.add(f.slice(0, -3));
  if (!local) seen.add(board.benchmark);
  // Register the importer first. Skip even the metadata refresh and offline rematch
  // so a pause preserves the entire last read, including any earlier failure.
  if (pausedBoard(board) || paused.has(board.benchmark)) {
    const file = f.replace(/\.ts$/, '');
    paused.add(board.benchmark).add(file);
    if (!only || only.includes(board.benchmark) || only.includes(file))
      console.log(`  ${board.benchmark}: paused pending permission for automated reads`);
    continue;
  }
  const chosen = !only || only.includes(board.benchmark) || only.includes(f.replace(/\.ts$/, ''));
  if (scoped && !chosen) continue;
  if (scoped) selected.add(board.benchmark);
  const kept = store.boards[board.benchmark];
  // Scoped reads commit new source declarations with the results. A failed
  // attempt must keep the sources, headline and parts describing its old rows.
  if (!dry && kept && (!scoped || partsOnly || rematch)) {
    if (board.host) kept.host = board.host;
    else delete kept.host;
    // A feed can change its scoring rule. Refresh that explanation only with its results.
    if (!board.headlineFromFeed) {
      if (board.headline) kept.headline = board.headline;
      else delete kept.headline;
    }
    if (board.static) kept.static = board.static;
    else delete kept.static;
    // and the other sources it reads beside the board
    if (board.sources) kept.sources = board.sources;
    else delete kept.sources;
    // and whether only a maintainer's computer can read it
    if (LOCAL_BOARDS[f.replace(/\.ts$/, '')]) kept.local = true;
    else delete kept.local;
    // so are the parts it declares up front. Parts an importer sets inside fetch() wait for its next read.
    // A refresh only adds or renames: parts an importer sets inside fetch() aren't declared here, so the stored ones
    // stay until its next read rewrites them all.
    if (board.parts && !board.partsFromFeed) {
      const parts = { ...(kept.parts ?? {}), ...(partsOf(board, storedRows(board.benchmark)) ?? {}) };
      if (Object.keys(parts).length) kept.parts = parts;
      else delete kept.parts;
    }
    // and the other measures it labels, once the parts are settled. Like parts, stats an importer sets inside
    // fetch() aren't declared up front, so a refresh keeps the stored ones until its next read rewrites them all.
    // (Until 2026-11-24 a refresh dropped them, so every --only run stripped other boards' stats, such as
    // replibench-aisi's, until the next full sync.)
    const declared = statsOf(board, storedRows(board.benchmark), kept.parts) ?? {};
    const fromFetch = Object.entries(kept.stats ?? {}).filter(([k]) => !(board.stats && k in board.stats));
    const stats = { ...Object.fromEntries(fromFetch), ...declared };
    if (Object.keys(stats).length) kept.stats = stats;
    else delete kept.stats;
    if (board.measures) {
      const measures = measuresOf(board, storedRows(board.benchmark));
      if (measures) kept.measures = measures;
      else delete kept.measures;
    }
  }
  if (rematch && !dry && kept) rematchBoard(board);
  if (partsOnly || rematch || !chosen) continue;
  // a paper's table read beside a live source, such as Kaggle's runs, is read every run so the live rows stay current
  if (!only && kept && board.static && !board.sources && !readsStaticToday(board.benchmark, kept.retrieved)) continue;
  if (!only && process.env.GITHUB_ACTIONS && LOCAL_BOARDS[f.replace(/\.ts$/, '')]) continue;
  if (!benchmarks.has(board.benchmark)) {
    console.log(`  ${f}: unknown benchmark ${board.benchmark}`);
    failed++;
    continue;
  }
  const resolve = resolverFor(board);
  try {
    begin();
    const pinned = board.archived;
    // people, random guessing and oracles are not models, so no board keeps them (scripts/lib/not-models.ts)
    const snapshot = await board.fetchWithTables?.((name) => resolve(name)?.id, today());
    const raw = withoutNonModels(snapshot?.rows ?? await board.fetch(), board.notModels);
    // Components have their own scope. Validate the whole capture before changing either output.
    let nextTables: string | undefined;
    if (snapshot) {
      tablesInput ??= readFileSync(tablesPath, 'utf8');
      nextTables = refreshBoardTables(tablesOutput ?? tablesInput, snapshot.tables, benchmarks, new Set(released.keys()));
    }
    const updateFields = (board: Leaderboard) => {
      const watched = review(raw, feedFields[board.benchmark], new Set(Object.keys(decided[board.benchmark] ?? {})));
      if (scoped) observed.add(board.benchmark);
      if (watched.fields.length) feedFields[board.benchmark] = watched.fields;
      if (watched.flags.length) fieldReview[board.benchmark] = watched.flags;
      else delete fieldReview[board.benchmark];
      if (dry && watched.flags.length) console.log(`    field watch: ${watched.flags.map((f) => `${f.field} (${f.kind}, ${f.why})`).join(', ')}`);
    };
    if (!board.retainDatedRuns && !board.retainParticipants) updateFields(board);
    const rows: Row[] = [];
    const others: Row[] = [];
    const unmatched = new Set<string>();
    for (const r of raw) {
      if (!Number.isFinite(r.score)) continue;
      if (r.source && !board.sources?.[r.source]) throw new Error(`row source ${r.source} is not in the board's sources`);
      if (r.date) r.date = day(r.date)!;
      const fixed = board.static === 'paper' && !board.sources;
      const { score, metrics, cost } = scoreValues(r, fixed, board.exactMetrics);
      const tokens = typeof r.tokens === 'number' && r.tokens > 0 ? Math.round(r.tokens) : null;
      const hit = resolve(r.model, r.date ?? r.reportedRelease);
      // a matched row's date column holds the model's release, so the board's own date goes in info.run
      const info = infoOf(r, resolve, !!hit, fixed);
      const extra: [(Metrics | null)?, Info?] = info ? [Object.keys(metrics).length ? metrics : null, info] : Object.keys(metrics).length ? [metrics] : [];
      if (!hit) {
        unmatched.add(r.model);
        const name = r.model.replace(/\s+/g, ' ').trim();
        if (name) others.push([board.benchmark, name, r.setting ?? null, r.harness ?? null, score, r.date ?? r.reportedRelease ?? null, cost, tokens, ...extra]);
        continue;
      }
      // place the score at the model's release, like Epoch, so charts over time line up
      const date = released.get(hit.id) ?? r.reportedRelease ?? r.date ?? null;
      rows.push([board.benchmark, hit.id, settingOf(r.setting, hit), r.harness ?? null, score, date, cost, tokens, ...extra]);
    }
    const previous = previousRows(board.benchmark);
    const duplicates = checkBoardIdentities(previous, { rows, others });
    // Keep the old field inventory with the old scores if a run disappears.
    if (board.retainDatedRuns) checkRetainedRuns(previous, { rows, others }, today(), board.retainDatedRuns);
    if (board.retainParticipants) checkRetainedParticipants(previous, { rows, others });
    if (board.retainDatedRuns || board.retainParticipants) updateFields(board);
    if (duplicates) console.log(`  ${board.benchmark}: preserving ${duplicates} existing ambiguous groups`);
    console.log(`  ${board.benchmark}: ${raw.length} rows, ${rows.length} matched${unmatched.size ? `, unmatched: ${[...unmatched].slice(0, 12).join(' | ')}` : ''}`);
    if (dry) {
      if (process.env.SYNC_DUMP)
        appendFileSync(process.env.SYNC_DUMP, JSON.stringify({ board: board.benchmark, reference: board.reference, harnesses: board.harnesses, showUnlistedHarness: board.showUnlistedHarness, verified: board.verified, parts: partsOf(board, [...rows, ...others]), rows, others, tables: snapshot?.tables }) + '\n');
      for (const r of rows.sort((a, b) => b[4] - a[4]).slice(0, 8)) console.log(`      ${r[4]}  ${r[1]}${r[2] ? ` (${r[2]})` : ''}${r[3] ? ` [${r[3]}]` : ''}${r[9] ? `  ${JSON.stringify(r[9]).slice(0, 160)}` : ''}`);
      continue;
    }
    // rows read from an archived copy of a page that refused the read replace the stored ones only when the copy is
    // newer than they are (scripts/lib/wayback.ts)
    const archived = board.archived;
    // A retired board can point directly at a fixed capture. Reading that same
    // capture again verifies the source without overwriting the stored results.
    // A live site's fallback sets archived during fetch and still uses the guard below.
    const directCapture = pinned && archived === pinned && board.feed === pinned.url;
    if (directCapture && kept?.archived?.url === pinned.url &&
        kept.retrieved === pinned.date && kept.archived.date === pinned.date && (rows.length || others.length)) {
      const sameRows = (a: Row[], b: Row[]) => {
        const keys = (items: Row[]) => items.map((r) => JSON.stringify(r)).sort();
        return JSON.stringify(keys(a)) === JSON.stringify(keys(b.filter((r) => r[0] === board.benchmark)));
      };
      if (sameRows(rows, store.rows) && sameRows(others, store.others ?? [])) {
        // A transient failure ends after the same pinned capture reproduces both row sets.
        delete kept.failed;
        continue;
      }
    }
    if (directCapture && kept?.retrieved && pinned.date <= kept.retrieved)
      throw new Error('the pinned capture did not reproduce the stored results');
    if (archived && kept?.retrieved && archived.date <= kept.retrieved)
      throw new Error(`the site refused the read, and its newest Wayback Machine capture (${archived.date}) is no newer than the stored rows`);
    if (!rows.length && !others.length) throw new Error('no rows');
    // a parser that breaks quietly often returns a handful of rows: keep the last good board instead
    const before = previous.rows.length + previous.others.length;
    const now = rows.length + others.length;
    if (before >= 20 && now < before / 2 && !process.argv.includes('--allow-drop'))
      throw new Error(`${now} entries against ${before} last time; rerun with --allow-drop if the board really shrank`);
    store.rows = store.rows.filter((r) => r[0] !== board.benchmark).concat(rows);
    store.others = (store.others ?? []).filter((r) => r[0] !== board.benchmark).concat(others);
    const parts = partsOf(board, [...rows, ...others]);
    const stats = statsOf(board, [...rows, ...others], parts);
    const measures = measuresOf(board, [...rows, ...others]);
    store.boards[board.benchmark] = { url: board.url, feed: archived && !directCapture ? `${board.feed}, read from the Wayback Machine capture of ${archived.date} (${archived.url}) because the site refused the sync's read` : board.feed, terms: board.terms, ...(board.host ? { host: board.host } : {}), ...(board.headline ? { headline: board.headline } : {}), ...(board.static ? { static: board.static } : {}), ...(LOCAL_BOARDS[f.replace(/\.ts$/, '')] ? { local: true as const } : {}), retrieved: archived?.date ?? today(), ...(archived ? { archived } : {}), rows: rows.length, unmatched: [...unmatched].sort(), ...(board.chart ? { chart: board.chart } : {}), ...(board.costPer === 'run' ? { costPer: 'run' as const } : {}), ...(board.reference?.length ? { reference: board.reference } : {}), ...(board.harnesses === 'system' ? { harnesses: 'system' as const, ...(board.showUnlistedHarness && { showUnlistedHarness: true as const }) } : {}), ...(board.verified ? { verified: board.verified } : {}), ...(parts ? { parts } : {}), ...(stats ? { stats } : {}), ...(measures ? { measures } : {}), ...(board.sources ? { sources: board.sources } : {}) };
    if (scoped) replaced.set(board.benchmark, { rows, others });
    if (nextTables !== undefined) tablesOutput = nextTables;
    if (store.unread) delete store.unread[board.benchmark];
  } catch (e) {
    failed++;
    const error = (e as Error).message;
    console.log(`  ${board.benchmark}: failed, ${store.boards[board.benchmark] ? 'keeping the last rows' : 'and it has never read'} (${error})`);
    // record the failure, so the Contribute page can list the importer. The next good read replaces the record.
    const failure = { date: today(), error: error.replace(/\s+/g, ' ').slice(0, 200) };
    if (!dry && store.boards[board.benchmark]) store.boards[board.benchmark].failed = failure;
    // A board that never read has no facts to hold the record, so its failure goes in `unread`. Before 2026-11-23
    // these failures went unrecorded: the health report and the sync's retry never saw them, and nine importers
    // added on 2026-11-20 failed every day unnoticed.
    else if (!dry) (store.unread ??= {})[board.benchmark] = { since: store.unread?.[board.benchmark]?.since ?? today(), ...failure };
  }
}

const unknown = (only ?? []).filter((id) => !seen.has(id));
if (unknown.length) {
  console.log(`No importer for: ${unknown.join(', ')}`);
  process.exit(1);
}

// An explicit request containing only paused boards must not advance the store date.
if (only?.length && only.every((id) => paused.has(id))) process.exit(0);

const fieldsNote = "The record fields each board's feed published at the last sync (scripts/lib/feed-fields.ts).";
const reviewNote = "Fields a board publishes that its importer may drop, or that the board added since the last sync. Wire them into the importer, or mark them reviewed in data/field-decisions.json.";
const byRelease = (a: Row, b: Row) => (a[5] ?? '').localeCompare(b[5] ?? '') || a[1].localeCompare(b[1]);
const byScore = (a: Row, b: Row) => b[4] - a[4] || a[1].localeCompare(b[1]);

// A targeted read leaves the full-sync timestamps and every unselected
// entry intact, including other boards in the very same rows file.
function scopedWrites() {
  const writes = new Map<string, string>();
  type Changes = Map<string, string | undefined>;
  const stage = (path: string, initial: string, sections: Record<string, Changes>) => {
    const before = existsSync(path) ? readFileSync(path, 'utf8') : initial;
    const after = updateScoreSections(before, sections);
    if (before !== after) writes.set(path, after);
  };
  const facts = (ids: Set<string>, values: Record<string, unknown>, pretty = false): Changes => {
    const changes: Changes = new Map();
    for (const id of ids) {
      const json = JSON.stringify(values[id], null, pretty ? 2 : 0);
      changes.set(id, json === undefined ? undefined : JSON.stringify(id) + ': ' + json.replace(/\n/g, '\n    '));
    }
    return changes;
  };
  const index = existsSync(outPath) ? readFileSync(outPath, 'utf8') : JSON.stringify({
    retrieved: null, rowsIn: ROWS_DIR + '/<first character of the board id>.json', boards: {}, columns: COLUMNS, otherColumns: OTHER_COLUMNS,
  }, null, 2) + '\n';
  const indexChanges: Record<string, Changes> = {
    boards: facts(selected, store.boards, true), unread: facts(selected, store.unread ?? {}, true),
  };
  // Some earlier snapshots still keep their rows in the index.
  const inline = Array.isArray(JSON.parse(index).rows);
  const shards = new Map<string, { rows: Changes; others: Changes }>();
  for (const [id, result] of replaced) {
    const shard = inline ? outPath : dataPath('scores', 'rows', shardOf(id) + '.json');
    if (!shards.has(shard)) shards.set(shard, { rows: new Map(), others: new Map() });
    const next = shards.get(shard)!;
    for (const kind of ['rows', 'others'] as const) {
      const rows = result[kind].sort(kind === 'rows' ? byRelease : byScore);
      next[kind].set(id, rows.map(r => JSON.stringify(r)).join(',\n    ') || undefined);
    }
  }
  for (const [path, changes] of shards) {
    if (inline) Object.assign(indexChanges, changes);
    else stage(path, '{\n  "rows": [\n  ],\n  "others": [\n  ]\n}\n', changes);
  }
  const after = updateScoreSections(index, indexChanges);
  if (index !== after) writes.set(outPath, after);
  const watched = new Set([...observed].filter(id => store.boards[id]));
  stage(fieldsPath, JSON.stringify({ note: fieldsNote, boards: {} }, null, 2) + '\n', { boards: facts(watched, feedFields) });
  stage(reviewPath, JSON.stringify({ note: reviewNote, updated: null, boards: {} }, null, 2) + '\n', { boards: facts(watched, fieldReview) });
  return writes;
}

if (!dry) {
  const writes = scoped ? scopedWrites() : undefined;
  if (tablesOutput !== undefined && tablesOutput !== tablesInput) {
    if (readFileSync(tablesPath, 'utf8') !== tablesInput) throw new Error('Measure tables changed during sync');
    writeFileSync(tablesPath, tablesOutput);
  }
  if (writes) {
    if (replaced.size) mkdirSync(dataPath('scores', 'rows'), { recursive: true });
    for (const [path, text] of writes) writeFileSync(path, text);
    console.log(`Updated ${replaced.size} selected boards.${failed ? ` ${failed} failed.` : ''}`);
  }
}
if (!dry && !scoped) {
  // on a full run, a board whose importer file is gone loses its rows
  if (!only)
    for (const id of Object.keys(store.boards))
      if (!seen.has(id) && !pausedBoard(store.boards[id], id)) {
        console.log(`  ${id}: no importer any more, rows removed`);
        delete store.boards[id];
      }
  if (!only) for (const id of Object.keys(store.unread ?? {})) if (!seen.has(id)) delete store.unread![id];
  store.rows = store.rows.filter((r) => store.boards[r[0]]);
  store.retrieved = today();
  store.columns = COLUMNS;
  // rows kept from a board that failed may predate the cost and tokens columns
  store.rows = store.rows.map((r) => paused.has(r[0]) ? r : [...r.slice(0, 6), r[6] ?? null, r[7] ?? null, ...(r[9] ? [r[8] ?? null, r[9]] : r[8] ? [r[8]] : [])] as Row);
  // Preserve the published row order within paused boards, including later manual matches.
  store.rows.sort((a, b) => a[0].localeCompare(b[0]) || (paused.has(a[0]) ? 0 : byRelease(a, b)));
  const others = (store.others ?? []).filter((r) => store.boards[r[0]]);
  others.sort((a, b) => a[0].localeCompare(b[0]) || (paused.has(a[0]) ? 0 : byScore(a, b)));
  const boards = Object.fromEntries(Object.entries(store.boards).sort(([a], [b]) => a.localeCompare(b)));
  // the field watch's two files: what each feed publishes, and what to review
  const sortKeys = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([id]) => store.boards[id]).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(fieldsPath, `{\n  "note": ${JSON.stringify(fieldsNote)},\n  "boards": {\n${Object.entries(sortKeys(feedFields)).map(([id, f]) => `    ${JSON.stringify(id)}: ${JSON.stringify(f)}`).join(',\n')}\n  }\n}\n`);
  const flagged = sortKeys(fieldReview);
  writeFileSync(reviewPath, `{\n  "note": ${JSON.stringify(reviewNote)},\n  "updated": ${JSON.stringify(today())},\n  "boards": {\n${Object.entries(flagged).map(([id, f]) => `    ${JSON.stringify(id)}: ${JSON.stringify(f)}`).join(',\n')}\n  }\n}\n`);
  console.log(`Field watch: ${Object.keys(flagged).length} boards with fields to review (data/scores/field-review.json).`);
  const unread = Object.fromEntries(Object.entries(store.unread ?? {}).sort(([a], [b]) => a.localeCompare(b)));
  writeScores({ retrieved: store.retrieved, boards, unread, columns: store.columns, rows: store.rows, otherColumns: OTHER_COLUMNS, others });
  if (rematch) console.log(`Rematch: ${rematched} unlisted entries now match a model.`);
  console.log(`Wrote ${store.rows.length} leaderboard scores and ${others.length} unlisted entries from ${Object.keys(store.boards).length} boards.${failed ? ` ${failed} failed.` : ''}`);
}
// a few boards fail on any day (sites go down). More than a tenth failing means something broader broke.
if (failed > files.length / 10) {
  console.log(`${failed} of ${files.length} importers failed.`);
  process.exit(1);
}
