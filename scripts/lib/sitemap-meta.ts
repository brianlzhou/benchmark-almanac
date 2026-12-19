// What the sitemap says about each page: the date its content last changed, and which sitemap file it goes in.
// astro.config.mjs gives both to @astrojs/sitemap.
//
// The date (lastmod). A search engine uses lastmod to decide what to fetch again, and it stops trusting the field
// when the dates move for no reason. A page about one record takes the newest date in that record's data: a
// benchmark page the day the record was added, or the newest score or lab report on it; a model page its newest
// score or card; a maker or category page the newest date among its benchmarks; a lab page the newest among its
// models and cards. A record with no date at all gets no lastmod, which the format allows. Pages built from the
// whole dataset (the home page, the tables, the charts) change with every sync, so they take the data's date.
//
// The file (chunk). Search Console reports indexing for each sitemap file, so the pages are split by kind. Benchmark
// pages with no scores are on their own because they are the shortest pages, and it shows whether a search engine
// treats them differently. Model pages with no scores are on their own for the same reason.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isHeadlineScore, normUnit } from '../../src/lib/score-units.ts';
import { isScoredTable, type MeasureTables } from '../../src/lib/measure-tables.ts';
import { buildLabLookup, makerIdWith, makerPartsWith } from '../../src/lib/maker-slug.ts';

/** The sitemap files, by name: sitemap-<name>-0.xml. Pages that fit none of the others go in "pages". */
export const SITEMAP_CHUNKS = ['benchmarks', 'benchmarks-no-scores', 'models', 'models-no-scores', 'makers', 'pages'] as const;
export type SitemapChunk = (typeof SITEMAP_CHUNKS)[number];

export interface SitemapMeta {
  /** The newest date in the data. */
  asOf: string;
  lastmodOf(url: string): string | undefined;
  chunkOf(url: string): SitemapChunk;
}

/** A full date from a day or a month ("2026-11" is the first of that month). Anything else is no date. */
export function isoDate(d: string | null | undefined): string | undefined {
  if (!d) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  if (/^\d{4}-\d{2}$/.test(d)) return `${d}-01`;
  return undefined;
}

interface Table {
  columns: string[];
  otherColumns?: string[];
  rows?: unknown[][];
  others?: unknown[][];
  retrieved?: string;
}
interface Doc {
  model?: string;
  lab?: string;
  date?: string;
  results?: { benchmark: string; score?: number | null; unit?: string; measure?: string }[];
}

interface Benchmark {
  id: string;
  org?: string;
  category?: string;
  added?: string;
  unit?: string;
  measures?: { id: string; unit?: string }[];
}

export function buildSitemapMeta(dataDir: string): SitemapMeta {
  const read = (f: string) => JSON.parse(readFileSync(join(dataDir, f), 'utf8'));
  const benchmarks: Benchmark[] = read('benchmarks.json');
  const byId = new Map(benchmarks.map((b) => [b.id, b]));
  const taskTables: MeasureTables = read('measure-tables.json');
  const models: { id: string; lab?: string }[] = read('models.json');
  const labs: { id: string; name: string; aliases?: string[] }[] = read('labs.json');
  const reviewed: { added?: { id: string; date: string }[] } = read('reviewed.json');
  const lb: Table = read('scores/leaderboards.json');
  const epoch: Table = read('scores/epoch.json');
  const docs: Doc[] = [...read('cards.json'), ...read('system-cards.json')];

  // each board's rows live in data/scores/rows/<first character of the board id>.json (scripts/lib/scores.ts)
  const files = readdirSync(join(dataDir, 'scores/rows'))
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => read(`scores/rows/${f}`) as Table);
  const boardRows = [...(lb.rows ?? []), ...files.flatMap((f) => f.rows ?? [])];
  const boardOthers = [...(lb.others ?? []), ...files.flatMap((f) => f.others ?? [])];

  const asOf = [epoch.retrieved, lb.retrieved, ...docs.map((d) => d.date), ...Object.values(taskTables).flat().map((t) => t.retrieved)].filter((d): d is string => !!d).sort().at(-1)!;
  const newest = new Map<string, string>();
  const bump = (path: string, raw: string | null | undefined) => {
    const d = isoDate(raw);
    if (d && d <= asOf && !((newest.get(path) ?? '') >= d)) newest.set(path, d);
  };

  const scored = new Set<string>();
  // models with a score on a board, an Epoch run, a launch post or a system card
  const scoredModels = new Set<string>();
  // rows name a model we track, "others" an entry we don't: both are scores on the benchmark's page
  const readRows = (columns: string[], rows: unknown[][], named: boolean) => {
    const [bi, mi, di, si] = ['benchmark', 'model', 'date', 'score'].map((c) => columns.indexOf(c));
    for (const r of rows) {
      const b = r[bi] as string;
      if (Number.isFinite(r[si])) scored.add(b);
      bump(`/benchmarks/${b}/`, r[di] as string | null);
      if (named) bump(`/models/${r[mi]}/`, r[di] as string | null);
      if (named && Number.isFinite(r[si])) scoredModels.add(r[mi] as string);
    }
  };
  readRows(lb.columns, boardRows, true);
  readRows(lb.otherColumns ?? lb.columns, boardOthers, false);
  readRows(epoch.columns, epoch.rows ?? [], true);
  readRows(epoch.otherColumns ?? epoch.columns, epoch.others ?? [], false);
  for (const d of docs) {
    if (d.model) bump(`/models/${d.model}/`, d.date);
    if (d.model && (d.results ?? []).some((r) => Number.isFinite(r.score))) scoredModels.add(d.model);
    if (d.lab) bump(`/labs/${d.lab}/`, d.date);
    for (const r of d.results ?? []) {
      // A citation can mention a benchmark without giving a numeric result.
      const b = byId.get(r.benchmark);
      const m = r.measure && b?.measures?.find((x) => x.id === r.measure);
      if (isHeadlineScore(r.score, r.unit, r.measure, b?.unit) ||
          (m && Number.isFinite(r.score) && normUnit(r.unit) === (m.unit ?? b?.unit ?? '%'))) {
        scored.add(r.benchmark);
      }
      bump(`/benchmarks/${r.benchmark}/`, d.date);
    }
  }

  // A result for one task counts on the benchmark page. Descriptive statistics alone do not.
  for (const [id, tables] of Object.entries(taskTables)) {
    if (tables.some(isScoredTable)) scored.add(id);
    for (const table of tables) bump(`/benchmarks/${id}/`, table.retrieved);
  }

  const labByName = buildLabLookup(labs);
  const reviewedOn = new Map((reviewed.added ?? []).map((a) => [a.id, a.date]));
  for (const b of benchmarks) {
    const path = `/benchmarks/${b.id}/`;
    bump(path, b.added);
    bump(path, reviewedOn.get(b.id));
    const d = newest.get(path);
    bump(`/categories/${b.category ?? 'other'}/`, d);
    for (const part of makerPartsWith(b.org ?? '', labByName)) {
      const maker = makerIdWith(part.text, labByName);
      if (maker) bump(`/makers/${maker}/`, d);
    }
  }
  for (const m of models) if (m.lab) bump(`/labs/${m.lab}/`, newest.get(`/models/${m.id}/`));

  const benchIds = new Set(benchmarks.map((b) => b.id));
  const modelIds = new Set(models.map((m) => m.id));
  const ONE_RECORD = /^\/(benchmarks|models|makers|labs|categories)\/[^/]+\/$/;
  return {
    asOf,
    lastmodOf(url) {
      const path = new URL(url).pathname;
      return newest.get(path) ?? (ONE_RECORD.test(path) ? undefined : asOf);
    },
    chunkOf(url) {
      const [, section, id, rest] = new URL(url).pathname.split('/');
      if (!id || rest) return 'pages';
      if (section === 'benchmarks') return benchIds.has(id) && !scored.has(id) ? 'benchmarks-no-scores' : 'benchmarks';
      if (section === 'models') return modelIds.has(id) && !scoredModels.has(id) ? 'models-no-scores' : 'models';
      if (section === 'makers') return section;
      return 'pages';
    },
  };
}
