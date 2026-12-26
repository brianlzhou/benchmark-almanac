// Builds public/data/almanac.db (and a gzipped copy) from data/: every lab, model, benchmark, leaderboard, score
// and lab document as one SQLite database. The /sql/ page queries it in the reader's browser, and readers can
// download it. data/ stays the source of truth: the file is rebuilt before every site build (npm "prebuild") and
// is never committed.
//
//   node scripts/build-db.ts            build it
//   node scripts/build-db.ts --check    build it, then run every example query on the /sql/ page
//
// It uses Node's own SQLite module (node:sqlite, Node 22.13 or later), so it needs no dependency. The tables and
// the credit text live in src/lib/db-schema.ts, which the /sql/ page also reads.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { ROOT, dataPath, readJson } from './lib/util.ts';
import { mockLeaderboard, voidStoredHeadline } from '../src/lib/score-eligibility.ts';
import { readScores } from './lib/scores.ts';
import { boardKindOf } from '../src/lib/board-updates.ts';
import { checkMeasureTables, harnessForMeasure, parseMeasureTables } from '../src/lib/measure-tables.ts';
import { isHeadlineScore, normUnit } from '../src/lib/score-units.ts';
import { TABLES, VIEWS, EXAMPLES, CREDIT_LINE, HOW_TO_CREDIT, LICENSE_NOTE, DATES_NOTE, SITE_URL, citation } from '../src/lib/db-schema.ts';
import { buildProductIndex, productForRow } from '../src/lib/product-analytics.ts';
import {
  benchmarkEvalSubject,
  buildHarnessIndex,
  buildLabIndex,
  classifyCardResult,
  classifyEntryKind,
  classifyNamedEntryKind,
  isDedicatedHarnessBenchmark,
  isProductOnlyBenchmark,
  resolveHarness,
} from '../src/lib/entry-kind.ts';
import type { Benchmark, Harness, Lab, Model, Product } from '../src/lib/types.ts';

const OUT_DIR = join(ROOT, 'public', 'data');
const OUT = join(OUT_DIR, 'almanac.db');

type Json = Record<string, any>;
const labs = readJson<Json[]>(dataPath('labs.json'));
const models = readJson<Json[]>(dataPath('models.json'));
const benchmarks = readJson<Json[]>(dataPath('benchmarks.json'));
const measureTables = parseMeasureTables(readFileSync(dataPath('measure-tables.json'), 'utf8'));
const launch = readJson<Json[]>(dataPath('cards.json'));
const docs = readJson<Json[]>(dataPath('system-cards.json'));
const epoch = readJson<Json>(dataPath('scores', 'epoch.json'));
const lb = readScores() as Json;
const abstracts = readJson<Record<string, Json>>(dataPath('abstracts.json'));
const github = readJson<Record<string, Json>>(dataPath('github.json'));
const harnesses = readJson<Harness[]>(dataPath('harnesses.json'));
const products = readJson<Product[]>(dataPath('products.json'));
const gyms = readJson<Json[]>(dataPath('gyms.json'));
checkMeasureTables(measureTables, new Set(benchmarks.map((b) => b.id)), new Set(models.map((m) => m.id)), {
  harnessIds: new Set(harnesses.map(h => h.id)),
  productIds: new Set(products.map(p => p.id)),
});
const productIndex = buildProductIndex(products);
const harnessByKey = buildHarnessIndex(harnesses);
const labByKey = buildLabIndex(labs as Lab[]);
const harnessIdOf = (raw: string | null | undefined, benchmark?: string) =>
  resolveHarness(raw, harnessByKey, benchmark ? { benchmark } : undefined)?.id ?? null;

// ---- the taxonomy's names, read from the site's module, which Node cannot import (it imports JSON bare) ----
const taxSrc = readFileSync(join(ROOT, 'src', 'lib', 'taxonomy.ts'), 'utf8');
const CATEGORY_NAME = Object.fromEntries([...(taxSrc.match(/CATEGORY_NAMES[^{]*\{([^}]*)\}/)?.[1] ?? '').matchAll(/'([\w-]+)':\s*'([^']+)'/g)].map((m) => [m[1], m[2]]));
const AREA_OF = new Map<string, string>();
for (const m of taxSrc.matchAll(/id:\s*'([\w-]+)',\s*name:\s*'[^']*',[\s\S]*?categories:\s*\[([^\]]*)\]/g)) for (const cat of m[2].matchAll(/'([\w-]+)'/g)) AREA_OF.set(cat[1], m[1]);
if (AREA_OF.size < 10) throw new Error('build-db: could not read the areas from src/lib/taxonomy.ts');
const areaOf = (category?: string) => (category && AREA_OF.get(category)) || 'other';

// ---- the rules the site uses (src/lib/data.ts), repeated here for a plain Node script ----------------------
const benchById = new Map(benchmarks.map((b) => [b.id, b]));
const modelById = new Map((models as Model[]).map((m) => [m.id, m]));
const entryKindCtx = {
  benchById: benchById as unknown as ReadonlyMap<string, Benchmark>,
  modelById,
  boards: lb.boards,
  productIndex,
  harnessByKey,
  labByKey,
};
const released = new Map(models.map((m) => [m.id, m.released ?? null]));
const EFFORT = /\b(none|minimal|low|medium|high|x-?high|max(?:imum)?)\s+(?:reasoning\s+)?(?:effort|reasoning|thinking)\b|\b(?:effort|reasoning|thinking)(?:\s+level)?[:=]?\s*\(?(none|minimal|low|medium|high|x-?high|max(?:imum)?)\b/i;
const effortOf = (text?: string) => {
  const m = text?.match(EFFORT);
  const w = (m?.[1] ?? m?.[2])?.toLowerCase().replace('-', '').replace('maximum', 'max');
  return w ? `${w} effort` : null;
};
const hostOf = (u: string | null | undefined) => (u ?? '').match(/https?:\/\/([^/\s?#]+)/i)?.[1].toLowerCase().replace(/^www\./, '') ?? '';
const readHosts = new Map(Object.entries<Json>(lb.boards).map(([id, x]) => [id, new Set([hostOf(x.url), hostOf(x.feed)].filter(Boolean))]));
type Via = 'epoch' | 'board' | 'lab' | 'paper' | 'unknown';
const viaOf = (r: any[]): Via => r[7] ?? (benchById.get(r[0])?.epoch?.runs === 'external' ? 'unknown' : 'epoch');

// A Creative Commons license a board's terms name. Code licenses (MIT, Apache) cover software, not the scores,
// so only Creative Commons names count. "Creative Commons NonCommercial 4.0" is CC BY-NC 4.0.
function ccLicense(terms: string): string | null {
  if (/Creative Commons Non-?Commercial 4\.0/i.test(terms)) return 'CC BY-NC 4.0';
  const m = terms.match(/\bCC[- ]BY(?:[- ](?:NC|SA|ND))*(?: \d\.\d)?|\bCC0(?: 1\.0)?/i);
  if (!m) return null;
  const raw = m[0].toUpperCase();
  if (raw.startsWith('CC0')) return 'CC0 1.0';
  const mods = [...raw.matchAll(/\b(NC|SA|ND)\b/g)].map((x) => x[1]);
  const version = raw.match(/\d\.\d/)?.[0];
  return `CC BY${mods.length ? `-${mods.join('-')}` : ''}${version ? ` ${version}` : ''}`;
}
const isNonCommercial = (terms: string) => /\bBY[- ]NC\b|CC[- ]BY[- ]NC|Creative Commons Non-?Commercial/i.test(terms);

// ---- build ----------------------------------------------------------------------------------------------
mkdirSync(OUT_DIR, { recursive: true });
const tmp = `${OUT}.tmp`;
rmSync(tmp, { force: true });
const db = new DatabaseSync(tmp);
for (const t of TABLES) {
  const cols = t.cols.map((c) => `${c.name} ${c.type}${c.key && t.cols.filter((x) => x.key).length === 1 ? ' PRIMARY KEY' : ''}`);
  db.exec(`create table ${t.name} (${cols.join(', ')})`);
}
const insert = (table: string) => {
  const t = TABLES.find((x) => x.name === table)!;
  const st = db.prepare(`insert into ${table} (${t.cols.map((c) => c.name).join(', ')}) values (${t.cols.map(() => '?').join(', ')})`);
  return (row: Record<string, unknown>) => st.run(...t.cols.map((c) => toSql(row[c.name])));
};
const toSql = (v: unknown): string | number | null => {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number' || typeof v === 'string') return v;
  return JSON.stringify(v);
};
const json = (v: unknown) => (v === undefined || v === null || (Array.isArray(v) && !v.length) ? null : JSON.stringify(v));

db.exec('begin');

const putLab = insert('labs');
for (const l of labs) putLab({ ...l, aliases: json(l.aliases) });

const putModel = insert('models');
for (const m of models) putModel({ ...m, card_url: m.card, epoch_name: m.epoch, aliases: json(m.aliases) });

const putBench = insert('benchmarks');
for (const b of benchmarks) {
  const repo = b.links?.repo as string | undefined;
  putBench({
    ...b,
    aliases: json(b.aliases),
    area: areaOf(b.category),
    category_name: CATEGORY_NAME[b.category ?? ''] ?? null,
    unit: b.unit ?? '%',
    better: b.better ?? 'higher',
    repo,
    github: repo?.match(/github\.com\/([^/\s?#]+\/[^/\s?#]+)/i)?.[1].replace(/\.git$/, '') ?? null,
    dataset: b.links?.dataset,
    leaderboard: b.links?.leaderboard,
    paper: b.links?.paper,
    site: b.links?.site,
    kaggle: b.links?.kaggle,
    evidence: json(b.evidence),
    epoch_name: b.epoch?.epoch_name,
    refreshes: json(b.refreshes),
    changes: json(b.changes),
    harness_scope: b.harnessScope ?? null,
    product_scope: b.productScope ?? null,
    eval_subject: benchmarkEvalSubject(b as Benchmark),
    env_id: b.envId ?? null,
    gym_scope: b.gymScope ?? null,
  });
}

const putBoard = insert('boards');
const boardInfo = new Map<string, { license: string | null; nc: boolean }>();
for (const [id, x] of Object.entries<Json>(lb.boards)) {
  const info = { license: ccLicense(x.terms ?? ''), nc: isNonCommercial(x.terms ?? '') };
  boardInfo.set(id, info);
  putBoard({
    benchmark: id,
    url: x.url,
    feed: x.feed,
    host: x.host,
    headline: x.headline,
    paper: x.static === 'paper' ? 1 : 0,
    update_status: boardKindOf(x, lb.retrieved, id),
    terms: x.terms,
    license: info.license,
    noncommercial: info.nc ? 1 : 0,
    retrieved: x.retrieved,
    rows: x.rows,
    unmatched: x.unmatched?.length ?? 0,
    cost_per: x.costPer,
    harnesses: x.harnesses ?? null,
    reference: json(x.reference),
    chart: json(x.chart),
    parts: json(x.parts),
    last_failed: x.failed?.date,
  });
}

const putScore = insert('scores');
const unitOf = (b: string) => benchById.get(b)?.unit ?? '%';
const counts = { leaderboard: 0, unlisted: 0, epoch: 0, collected: 0, card: 0 };
// leaderboard rows: benchmark, model, setting, harness, score, date, cost, tokens, metrics, info
for (const r of lb.rows as any[][]) {
  const info = boardInfo.get(r[0]);
  const prod = productForRow(productIndex, { benchmark: r[0], model: r[1], harness: r[3] }, lb.boards[r[0]]);
  putScore({
    benchmark: r[0], model: r[1], entry_kind: classifyEntryKind(entryKindCtx, r[0], r[1], r[3], r[9]), source: 'leaderboard',
    independent: Number(!mockLeaderboard(r[0])), claim: 0, site_hidden: Number(voidStoredHeadline(r)),
    setting: r[2], harness: r[3], harness_id: harnessIdOf(r[3], r[0]), product_id: prod?.id ?? null, value: r[4], unit: unitOf(r[0]), date: r[5] ?? released.get(r[1]) ?? null,
    cost: r[6] ?? null, price_as_of: r[9]?.priceAsOf ?? null, cached_input_raw: r[9]?.cachedInputRaw ?? null,
    tokens: r[7] ?? null, metrics: json(r[8]), license: info?.license, noncommercial: info?.nc ? 1 : 0,
  });
  counts.leaderboard++;
}
for (const r of (lb.others ?? []) as any[][]) {
  const info = boardInfo.get(r[0]);
  const prod = productForRow(productIndex, { benchmark: r[0], model: '', name: r[1], harness: r[3] }, lb.boards[r[0]]);
  putScore({
    benchmark: r[0], entry_name: r[1], entry_kind: classifyNamedEntryKind(benchById.get(r[0]), r[9]), source: 'leaderboard',
    independent: Number(!mockLeaderboard(r[0])), claim: 0, site_hidden: Number(voidStoredHeadline(r)),
    setting: r[2], harness: r[3], harness_id: harnessIdOf(r[3], r[0]), product_id: prod?.id ?? null, value: r[4], unit: unitOf(r[0]), date: r[5] ?? null,
    cost: r[6] ?? null, price_as_of: r[9]?.priceAsOf ?? null, cached_input_raw: r[9]?.cachedInputRaw ?? null,
    tokens: r[7] ?? null, metrics: json(r[8]), license: info?.license, noncommercial: info?.nc ? 1 : 0,
  });
  counts.unlisted++;
}
// Epoch AI rows: benchmark, model, setting, harness, score, date, metrics, via, from
// Preserve unlinked copies too. Never substitute a source label for a catalog model id.
for (const [list, linked] of [[epoch.rows, true], [epoch.others ?? [], false]] as const) {
  for (const r of list as any[][]) {
    const via = viaOf(r);
    const own = via === 'epoch';
    const hidden = via === 'board' && readHosts.has(r[0]) && (!hostOf(r[8]) || readHosts.get(r[0])!.has(hostOf(r[8])));
    const prod = linked ? productForRow(productIndex, { benchmark: r[0], model: r[1], harness: r[3] }, lb.boards[r[0]]) : null;
    const identity = linked
      ? { model: r[1], entry_kind: classifyEntryKind(entryKindCtx, r[0], r[1], r[3]) }
      : { entry_name: r[1], entry_kind: 'unlisted' };
    putScore({
      benchmark: r[0], ...identity, source: own ? 'epoch' : 'collected', via: own ? null : via, from_source: own ? null : (r[8] ?? null),
      independent: own || via === 'board' ? 1 : 0, claim: own || via === 'board' ? 0 : 1, site_hidden: hidden ? 1 : 0,
      setting: r[2], harness: r[3], harness_id: harnessIdOf(r[3], r[0]), product_id: prod?.id ?? null, value: r[4], unit: unitOf(r[0]), date: r[5] ?? (linked ? released.get(r[1]) : null) ?? null,
      metrics: json(r[6]), license: epoch.license, noncommercial: 0,
    });
    counts[own ? 'epoch' : 'collected']++;
  }
}
// lab numbers in the benchmark's own unit, as the site counts them
const putCard = insert('cards');
const putResult = insert('card_results');
for (const [kind, list] of [['launch', launch], ['system-card', docs]] as const) {
  for (const d of list) {
    putCard({ ...d, kind });
    for (const r of d.results as Json[]) {
      const { kind: entryKind, harness } = classifyCardResult(entryKindCtx, d.model, { benchmark: r.benchmark, harnessId: r.harnessId, mixedHarnesses: r.mixedHarnesses });
      putResult({ card: d.id, ...r, harness_id: r.harnessId ?? null, mixed_harnesses: Number(!!r.mixedHarnesses) });
      const b = benchById.get(r.benchmark);
      if (!b || !isHeadlineScore(r.score, r.unit, r.measure, b.unit)) continue;
      const u = normUnit(r.unit);
      const prod = productForRow(productIndex, { benchmark: r.benchmark, model: d.model, harness }, lb.boards[r.benchmark]);
      putScore({
        benchmark: r.benchmark, model: d.model, entry_kind: entryKind, source: 'card', independent: 0, claim: 1, site_hidden: 0,
        setting: effortOf(r.as_written), harness, harness_id: r.harnessId ?? null, product_id: prod?.id ?? null, value: r.score, unit: u, date: d.date, card: d.id, noncommercial: 0,
      });
      counts.card++;
    }
  }
}

const putFacet = insert('facets');
const facetFile = readJson<{ benchmarks: Record<string, Record<string, unknown>> }>(dataPath('facets.json'));
for (const [benchmark, f] of Object.entries(facetFile.benchmarks)) {
  if (!benchById.has(benchmark)) continue;
  for (const [facet, v] of Object.entries(f)) for (const value of Array.isArray(v) ? v : v == null ? [] : [v]) putFacet({ benchmark, facet, value: String(value) });
}

// The source reports each task separately. Never promote one of these columns to an overall score.
const putMeasure = insert('measure_results');
let harnessMeasureValues = 0;
let productMeasureValues = 0;
for (const [benchmark, tables] of Object.entries(measureTables)) {
  for (const t of tables) {
    for (const r of t.rows) {
      for (const [i, value] of r.values.entries()) {
        if (value === null) continue;
        const c = t.columns[i];
        const harnessId = harnessForMeasure(r, c.name);
        if (harnessId) harnessMeasureValues++;
        if (r.productId) productMeasureValues++;
        putMeasure({
          benchmark, table_id: t.key, title: t.title, conditions: t.condition, note: t.note,
          label: r.label, model: r.model, setting: r.setting, harness_id: harnessId, product_id: r.productId,
          measure: c.name, definition: c.definition, kind: c.kind, unit: c.unit, better: c.better, target: c.target, value,
          source: t.source, locator: t.locator, retrieved: t.retrieved,
        });
      }
    }
  }
}

const putEci = insert('eci');
for (const e of epoch.eci as Json[]) putEci(e);

const putAbstract = insert('abstracts');
for (const [id, a] of Object.entries(abstracts)) if (benchById.has(id)) putAbstract({ benchmark: id, ...a });

const putRepo = insert('repos');
for (const [repo, g] of Object.entries(github)) putRepo({ repo, stars: g.stars, license: g.license, pushed: g.pushed, archived: g.archived ? 1 : 0 });

const putHarness = insert('harnesses');
for (const h of harnesses) putHarness({ ...h, aliases: json(h.aliases) });

const putProduct = insert('products');
for (const p of products) {
  putProduct({
    id: p.id,
    name: p.name,
    maker: p.maker,
    kind: p.kind,
    backing: p.backing,
    tools: json(p.tools),
    harness_id: p.harnessId ?? null,
    url: p.url,
    launched: p.launched ?? null,
    aliases: json([...p.aliases, ...(p.harnessAliases ?? [])]),
  });
}

const putComparison = insert('harness_comparisons');
const putReference = insert('reference_harnesses');
for (const b of benchmarks) {
  const ref = b.referenceHarness;
  if (ref) putReference({ benchmark: b.id, harness_id: ref.id, source: ref.source });
  for (const id of b.descriptiveHarnesses ?? []) putComparison({ benchmark: b.id, harness_id: id });
}

const putGym = insert('gyms');
for (const g of gyms) {
  putGym({
    id: g.id,
    name: g.name,
    kind: g.kind,
    domain: g.domain,
    org: g.org,
    released: g.released ?? null,
    reality: g.reality,
    reward: g.reward,
    task_mode: g.taskMode,
    interfaces: json(g.interfaces),
    scale: g.scale ?? null,
    has_held_out_eval: g.hasHeldOutEval ? 1 : 0,
    license: g.license ?? null,
    benchmark_id: g.benchmarkId ?? null,
    repo: g.links?.repo ?? null,
    paper: g.links?.paper ?? null,
    site: g.links?.site ?? null,
    dataset: g.links?.dataset ?? null,
    description: g.description,
    aliases: json(g.aliases),
  });
}

// the day the data stands at: the newest card, Epoch AI read or board read
const asOf = [epoch.retrieved, lb.retrieved, ...launch.map((d) => d.date)].filter(Boolean).sort().at(-1) as string;
const built = new Date().toISOString().slice(0, 10);
const cite = citation(built);
const putAbout = insert('about');
for (const [key, value] of [
  ['name', 'Benchmark Almanac'],
  ['url', `${SITE_URL}/`],
  ['built', built],
  ['data_as_of', asOf],
  ['credit', CREDIT_LINE],
  ['how_to_credit', HOW_TO_CREDIT.join(' ')],
  ['citation', cite.text],
  ['bibtex', cite.bibtex],
  ['license', LICENSE_NOTE],
  ['dates', DATES_NOTE],
]) putAbout({ key, value });

db.exec('commit');

for (const [t, cols] of [
  ['scores', ['benchmark', 'model', 'entry_kind', 'harness_id', 'product_id']],
  ['card_results', ['benchmark', 'card', 'harness_id']],
  ['measure_results', ['benchmark']],
  ['cards', ['model', 'lab']],
  ['models', ['lab']],
  ['benchmarks', ['family', 'category', 'area', 'eval_subject', 'env_id']],
  ['facets', ['benchmark', 'facet']],
] as const)
  for (const c of cols) db.exec(`create index ${t}_${c} on ${t}(${c})`);
for (const v of VIEWS) db.exec(`create view ${v.name} as ${v.sql}`);
db.exec('analyze');
db.exec('vacuum');

if (process.argv.includes('--check')) {
  for (const ex of EXAMPLES) {
    const t0 = performance.now();
    const rows = db.prepare(ex.sql).all();
    console.log(`  ${ex.id}: ${rows.length} rows, ${(performance.now() - t0).toFixed(0)} ms`);
    if (!rows.length) throw new Error(`build-db: example ${ex.id} returned no rows`);
  }
  const countOf = (sql: string) => Number((db.prepare(sql).get() as { n: number }).n);
  const expectedScores = counts.leaderboard + counts.unlisted + counts.epoch + counts.collected + counts.card;
  const expectedHarnessScope = benchmarks.filter((b) => !!b.harnessScope).length;
  const expectedProductOnly = benchmarks.filter((b) => isProductOnlyBenchmark(b as Benchmark)).length;
  const expectedDedicatedHarness = benchmarks.filter((b) => !isProductOnlyBenchmark(b as Benchmark) && isDedicatedHarnessBenchmark(b as Benchmark)).length;
  // A count alone cannot detect a link assigned to the wrong benchmark.
  const sourceFields = ['repo', 'dataset', 'leaderboard', 'paper', 'site', 'kaggle'];
  const sources = db.prepare(`select id, ${sourceFields.join(', ')}, evidence from benchmarks`).all();
  for (const row of sources) {
    const b = benchById.get(row.id);
    if (!b) throw new Error(`build-db: unknown benchmark ${row.id}`);
    for (const key of sourceFields) {
      if (row[key] !== toSql(b.links?.[key])) throw new Error(`build-db: ${b.id} lost its ${key} link`);
    }
    if (row.evidence !== json(b.evidence)) throw new Error(`build-db: ${b.id} evidence changed`);
  }
  const checks: [string, number, number][] = [
    ['benchmark sources checked', sources.length, benchmarks.length],
    ['harness links on task results', countOf('select count(*) as n from measure_results m join harnesses h on h.id = m.harness_id'), harnessMeasureValues],
    ['product links on task results', countOf('select count(*) as n from measure_results m join products p on p.id = m.product_id'), productMeasureValues],
    ['scores total preserved', countOf('select count(*) as n from scores'), expectedScores],
    ['unknown scores.entry_kind', countOf("select count(*) as n from scores where entry_kind not in ('model','lab','agent','product','blend','unlisted')"), 0],
    ['product-only rows in model_scores', countOf("select count(*) as n from model_scores ms join benchmarks b on b.id = ms.benchmark where b.product_scope = 'product-only'"), 0],
    ['product-only rows in best_independent', countOf("select count(*) as n from best_independent bi join benchmarks b on b.id = bi.benchmark where b.product_scope = 'product-only'"), 0],
    ['incorrect entry kind on product-only boards', countOf("select count(*) as n from scores s join benchmarks b on b.id = s.benchmark where b.product_scope = 'product-only' and s.entry_kind not in ('product','blend')"), 0],
    ['dedicated-harness rows in model_scores', countOf("select count(*) as n from model_scores ms join benchmarks b on b.id = ms.benchmark where b.eval_subject = 'harness' or b.harness_scope is not null"), 0],
    ['dedicated-harness rows in best_independent', countOf("select count(*) as n from best_independent bi join benchmarks b on b.id = bi.benchmark where b.eval_subject = 'harness' or b.harness_scope is not null"), 0],
    [
      'model_scores matches model/lab on eval_subject=model',
      countOf('select count(*) as n from model_scores'),
      countOf("select count(*) as n from scores s join benchmarks b on b.id = s.benchmark where s.entry_kind in ('model','lab') and s.site_hidden = 0 and b.eval_subject = 'model'"),
    ],
    [
      'best_independent stays inside model_scores independent rows',
      countOf('select count(*) as n from best_independent'),
      countOf('select count(*) as n from (select distinct benchmark, model from model_scores where independent = 1)'),
    ],
    ['benchmarks.harness_scope count', countOf('select count(*) as n from benchmarks where harness_scope is not null'), expectedHarnessScope],
    ['benchmarks.eval_subject=product count', countOf("select count(*) as n from benchmarks where eval_subject = 'product'"), expectedProductOnly],
    ['benchmarks.eval_subject=harness count', countOf("select count(*) as n from benchmarks where eval_subject = 'harness'"), expectedDedicatedHarness],
    ['invalid reference harness', countOf("select count(*) as n from reference_harnesses r left join harnesses h on h.id = r.harness_id left join benchmarks b on b.id = r.benchmark where h.id is null or h.kind <> 'reference' or b.id is null or b.eval_subject <> 'model' or r.source is null"), 0],
    ['invalid comparison participant', countOf('select count(*) as n from harness_comparisons c left join harnesses h on h.id = c.harness_id left join benchmarks b on b.id = c.benchmark where h.id is null or b.id is null'), 0],
    ['scored comparison in harness_evals', countOf("select count(*) as n from harness_evals where board_policy = 'comparison' and (rows > 0 or models > 0 or canonical_harnesses < 2)"), 0],
    ['omitted eval_subject=harness in harness_evals', countOf("select count(*) as n from benchmarks b where b.eval_subject = 'harness' and not exists (select 1 from harness_evals he where he.benchmark = b.id)"), 0],
    ['omitted product_scope=product-only in product_evals', countOf("select count(*) as n from benchmarks b where b.product_scope = 'product-only' and not exists (select 1 from product_evals pe where pe.benchmark = b.id)"), 0],
    ['inferred product-only label in product_evals', countOf("select count(*) as n from product_evals where product_scope = 'product-only' and scope_source <> 'explicit'"), 0],
  ];
  for (const [label, got, want] of checks) {
    if (got !== want) throw new Error(`build-db: invariant failed (${label}): got ${got}, expected ${want}`);
  }
  for (const view of ['product_scores', 'product_evals', 'harness_evals'] as const) {
    if (countOf(`select count(*) as n from ${view}`) === 0) throw new Error(`build-db: view ${view} is empty`);
  }
  console.log(`  invariants: ${checks.length + 3}/${checks.length + 3} passed (harness_scope=${expectedHarnessScope}, product=${expectedProductOnly}, harness=${expectedDedicatedHarness})`);
}
db.close();
renameSync(tmp, OUT);
const raw = readFileSync(OUT);
const gz = gzipSync(raw, { level: 9 });
writeFileSync(`${OUT}.gz`, gz);
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
console.log(
  `wrote public/data/almanac.db: ${mb(statSync(OUT).size)}, ${mb(gz.length)} gzipped. Scores: ${counts.leaderboard} board, ${counts.unlisted} unlisted, ${counts.epoch} Epoch AI runs, ${counts.collected} collected, ${counts.card} lab numbers.`,
);
