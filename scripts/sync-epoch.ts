// Refreshes data/scores/epoch.json from Epoch AI's benchmark data (CC BY 4.0), and adds any new Epoch
// model or benchmark to the registries so every score points at a known record.
//
// usage: node scripts/sync-epoch.ts [--zip path/to/benchmark_data.zip] [--allow-drop]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dataPath, readJson, writeJson, key, slug, parseCsv, today } from './lib/util.ts';
import { epochNamedClaim, epochReleaseDate, arcRunSetting, epochModelOverride, epochSetting, epochScoreColumn, epochSecondaryMetrics, epochBenchmarkOverride, epochRecord, futureSearchScore, retainsFutureSearch, researchName, researchFile } from './lib/epoch-mapping.ts';
import { proofBenchEdition, proofFile, proofSource, retainsProofRuns, type ProofShard } from './lib/epoch-proofbench.ts';
import { classicModels, classicSource, retainClassic } from './lib/epoch-helm-classic.ts';
import { liveBenchCopies, type LiveBenchShard } from './lib/epoch-livebench.ts';
import { provenance, excludedEpochFeed, type Via, type EpochRow } from './lib/epoch-provenance.ts';
import { isTerminal, terminalName, terminalFile, terminalExpected, terminalCopy, retainsTerminal, type TerminalShard } from './lib/epoch-terminal-bench.ts';
import { chessName, chessFile, chessHeader, chessData, retainsChess } from './lib/epoch-precision-chess.ts';

const ZIP_URL = 'https://epoch.ai/data/benchmark_data.zip';

// Epoch benchmark name -> [csv file, score column] where its metadata leaves them blank
const FILE_GUESS: Record<string, [string, string]> = {
  // Epoch publishes centipawn loss in mean_score. Its cross-scorer column uses a different scale.
  [chessName]: [chessFile, 'mean_score'],
  'SWE-Bench verified': ['swe_bench_verified.csv', 'Best score (across scorers)'],
  'Lech Mazur Writing': ['lech_mazur_writing_external.csv', 'Mean score'],
  HLE: ['hle_external.csv', 'Accuracy'],
  DeepSWE: ['deepswe_external.csv', 'Pass@1'],
  CursorBench: ['cursorbench_external.csv', 'Score'],
  LiveBench: ['live_bench_external.csv', 'Global average'],
  VideoMME: ['video_mme_external.csv', 'Overall (no subtitles)'],
  BoolQ: ['bool_q_external.csv', 'Score'],
  CSQA2: ['common_sense_qa_2_external.csv', 'Score'],
  CritPt: ['critpt_external.csv', 'Accuracy'],
  GBAEval: ['gbaeval_external.csv', 'Overall score'],
  'GDP.pdf': ['gdp_pdf_external.csv', 'GDP.pdf score'],
  SciCode: ['scicode_external.csv', 'Score'],
  'WebDev Arena': ['webdev_arena_external.csv', 'Arena Score'],
  'Blueprint-Bench 2': ['blueprint_bench_2_external.csv', 'Score'],
  MindCube: ['mindcube_external.csv', 'Overall score'],
  'SpatialViz-Bench': ['spatialviz_bench_external.csv', 'Overall score'],
  EnigmaEval: ['enigma_eval_external.csv', 'Accuracy'],
  AlgoTune: ['algotune_external.csv', 'Score'],
  'ALE-Bench': ['ale_bench_external.csv', 'Performance'],
  'Vending-Bench 2': ['vending_bench_2_external.csv', 'Score'],
  'FrontierMath-Erdos': ['frontiermath_erdos.csv', 'Best score (across scorers)'],
  ScienceQA: ['science_qa_external.csv', 'Score'],
  ForecastBench: ['forecastbench_external.csv', 'Overall score'],
  'BTF-3': ['btf3_external.csv', 'Pooled score'],
  'SpireClimb (Slay the Spire 1, Ascension 20 Heart)': ['spireclimb_sts1_a20_heart.csv', 'Best score (across scorers)'],
  'SpireClimb (Slay the Spire 2, Ascension 10)': ['spireclimb_sts2_a10.csv', 'Best score (across scorers)'],
};
const NON_PCT: Record<string, string> = {
  [chessName]: 'score',
  'WebDev Arena': 'elo',
  'METR Time Horizons': 'minutes',
  'Vending-Bench 2': 'usd',
  'ALE-Bench': 'rating',
  'Lech Mazur Writing': 'score',
  ForecastBench: 'brier',
  'BTF-3': 'score',
  AlgoTune: 'speedup',
  [researchName]: 'score',
};
// names for Epoch benchmarks the registry does not have yet
const EPOCH_NAME: Record<string, string> = {
  'GPQA diamond': 'GPQA Diamond',
  'SWE-Bench verified': 'SWE-bench Verified',
  HLE: "Humanity's Last Exam",
  'ARC AI2': 'ARC-Challenge',
  BBH: 'BIG-Bench Hard',
  [terminalName]: 'Terminal-Bench 2.0',
  'METR Time Horizons': 'METR Time Horizon',
  'MATH level 5': 'MATH Level 5',
};
const EFFORT = /^(max|xhigh|high|medium|low|minimal|none|thinking|non-thinking|nothinking|\d+[Kk])$/;
const VERSION = /^(.*\S)\s+\(((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec) \d{4})\)$/;

// ---- load the export --------------------------------------------------------------------------------
const zipArg = process.argv.indexOf('--zip');
let zip = zipArg > 0 ? process.argv[zipArg + 1] : '';
if (!zip) {
  const dir = mkdtempSync(join(tmpdir(), 'epoch-'));
  zip = join(dir, 'benchmark_data.zip');
  const res = await fetch(ZIP_URL, { signal: AbortSignal.timeout(180_000) });
  if (!res.ok) throw new Error(`Epoch download failed: ${res.status}`);
  writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
}
const file = (name: string): Record<string, string>[] | null => {
  // the index files sit in a subfolder in newer exports
  for (const path of [name, `epoch_capabilities_index/${name}`]) {
    try {
      const text = execFileSync('unzip', ['-p', zip, path], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
      if (text.trim()) return parseCsv(text);
    } catch {
      // try the next path
    }
  }
  return null;
};

interface Lab {
  id: string;
  name: string;
  aliases?: string[];
}
interface Model {
  id: string;
  name: string;
  version?: string;
  lab?: string;
  released?: string;
  weights?: string;
  epoch?: string;
  [k: string]: unknown;
}
interface Bench {
  id: string;
  name: string;
  unit?: string;
  better?: string;
  edi?: number;
  epoch?: Record<string, unknown>;
  [k: string]: unknown;
}
const labs = readJson<Lab[]>(dataPath('labs.json'));
const models = readJson<Model[]>(dataPath('models.json'));
const benchmarks = readJson<Bench[]>(dataPath('benchmarks.json'));

const labOf = new Map<string, string>();
for (const l of labs) for (const a of [l.name, ...(l.aliases ?? [])]) labOf.set(a.toLowerCase(), l.id);
function labId(org: string): string | undefined {
  const o = org.split(',')[0].trim();
  if (!o) return undefined;
  const hit = labOf.get(o.toLowerCase());
  if (hit) return hit;
  const id = slug(o);
  labs.push({ id, name: o, aliases: [o] });
  labOf.set(o.toLowerCase(), id);
  console.log(`  new lab: ${o}`);
  return id;
}

// ---- models -----------------------------------------------------------------------------------------
const versions = (file('model_metadata.csv') ?? []).filter(r => r.model_version);
const meta = new Map(versions.map(r => [r.model_version, r]));
const byGroup = new Map(models.filter((m) => m.epoch).map((m) => [m.epoch!, m]));
const byKey = new Map(models.map((m) => [key(m.version ? `${m.name} (${m.version})` : m.name), m]));
function modelFor(group: string): Model {
  const hit = byGroup.get(group) ?? byKey.get(key(group));
  if (hit) {
    hit.epoch ??= group;
    return hit;
  }
  const rows = [...meta.values()].filter((r) => r.model_group === group);
  const vm = group.match(VERSION);
  const acc = rows.map((r) => r.accessibility).join(' ');
  const m: Model = {
    id: slug(group),
    name: vm ? vm[1] : group,
    ...(vm ? { version: vm[2].replace('Sept', 'Sep') } : {}),
    lab: labId(rows[0]?.organization ?? ''),
    released: rows.map((r) => r.date).filter(Boolean).sort()[0],
    weights: /open weights/i.test(acc) ? 'open' : acc.trim() ? 'closed' : undefined,
    epoch: group,
  };
  models.push(m);
  byGroup.set(group, m);
  console.log(`  new model: ${group}`);
  return m;
}

// ---- benchmarks -------------------------------------------------------------------------------------
const byEpoch = new Map(benchmarks.filter((b) => b.epoch?.epoch_name).map((b) => [b.epoch!.epoch_name as string, b]));
const benchByKey = new Map(benchmarks.map((b) => [key(b.name), b]));
// an Epoch file that holds a later version (epochRecord) takes its name and metadata to that version's record, and
// leaves the record it sat on before
for (const [ename] of byEpoch) {
  const id = epochRecord(ename);
  if (!id) continue;
  const target = benchmarks.find((b) => b.id === id);
  if (!target) throw new Error(`Epoch's ${ename} belongs on ${id}, which isn't in data/benchmarks.json`);
  for (const b of benchmarks)
    if (b !== target && b.epoch?.epoch_name === ename) {
      // Epoch's difficulty index (edi) is a number about Epoch's benchmark, so it moves too
      delete b.epoch;
      delete b.edi;
    }
  target.epoch = { ...(target.epoch ?? {}), epoch_name: ename };
  byEpoch.set(ename, target);
}
function benchFor(ename: string, released?: string): Bench {
  const pinned = epochRecord(ename);
  const hit = (pinned ? benchmarks.find((b) => b.id === pinned) : undefined) ?? byEpoch.get(ename) ?? benchByKey.get(key(EPOCH_NAME[ename] ?? ename));
  if (hit) return hit;
  const name = EPOCH_NAME[ename] ?? ename;
  const b: Bench = { id: slug(name), name, released: released?.slice(0, 7), unit: '%', confidence: 'likely', epoch: { epoch_name: ename } };
  benchmarks.push(b);
  benchByKey.set(key(name), b);
  console.log(`  new benchmark: ${ename}. Add a description in data/benchmarks.json.`);
  return b;
}

const bmeta = file('benchmark_metadata.csv') ?? [];
// via and from: where Epoch got the score (scripts/lib/epoch-provenance.ts). Appended last, so readers that take
// the first fields by position keep working.
// Preserve the two earlier snapshots even if the export omits their files.
const prior = readJson<{ rows: EpochRow[]; others?: EpochRow[] }>(dataPath('scores', 'epoch.json'));
const retain = (row: EpochRow) => row[0] === 'critpt' || row[0] === 'critpt-v2';
const rows = prior.rows.filter(retain);
// Same fields as rows, but the second field is the unresolved source name. Never create a guessed model.
const others = (prior.others ?? []).filter(retain);
const skipped: Record<string, number> = {};
const skip = (why: string) => (skipped[why] = (skipped[why] ?? 0) + 1);
// FutureSearch has a different unit and publisher from USTC's identically titled benchmark.
// Reserve the title and feed before fuzzy matching. Stage the copies until every prior result is accounted for.
const researchId = epochRecord(researchName)!;
const research = benchmarks.find(b => b.id === researchId);
if (!research || research.unit !== 'score') throw new Error('Missing FutureSearch benchmark or wrong unit');
const researchKey = (name: string) => key(name) === key(researchName) || key(name) === key(research.name);
const researchHeaders = bmeta.filter(m => researchKey(m.benchmark) || m.source_file === researchFile);
const researchCopies: EpochRow[] = [];
// Never discard unexpected unlisted or legacy USTC tuples if only part of the catalog migration landed.
if (prior.rows.some(r => r[0] === 'deepresearch-bench') ||
    prior.others?.some(r => r[0] === researchId || r[0] === 'deepresearch-bench'))
  throw new Error('Review the FutureSearch and USTC copies before refreshing Epoch');
const knownResearch = prior.rows.filter(r => r[0] === researchId);
let researchExpected = 0;
// The December archive leaves both mapping fields blank. Keep a partial update
// or a renamed score column from replacing the reviewed centipawn measurements.
const chess = benchmarks.find(b => b.id === 'precision-chess');
const chessHeaders = bmeta.filter(m => key(m.benchmark) === key(chessName) || m.source_file === chessFile);
const priorChess = prior.rows.filter(r => r[0] === 'precision-chess');
const unlistedChess = (prior.others ?? []).filter(r => r[0] === 'precision-chess');
const chessRuns: EpochRow[] = [];
let chessExpected = 0;
// The Terminal-Bench feed mixes model release dates with dates on the board.
// Validate editions, models and continuity before replacing any of its rows.
const terminalHeaders = bmeta.filter(m => m.benchmark === terminalName || m.source_file === terminalFile);
const terminalShard = readJson<TerminalShard>(dataPath('scores', 'rows', 't.json'));
const terminalCopies: EpochRow[] = [];
let expectedTerminal = 0;
// Unmarked ProofBench runs can only be placed after resolving each model.
const proofCopies: EpochRow[] = [];
const classic = new Map<string, EpochRow[]>([['boolq', []], ['gsm8k', []]]);
const proofShard = readJson<ProofShard>(dataPath('scores', 'rows', 'p.json'));
let proofExpected = 0;
// per benchmark, how many rows came from each kind of source, printed at the end for a person to check
const viaCount = new Map<string, Partial<Record<Via, number>>>();

for (const m of [...bmeta, ...Object.keys(FILE_GUESS).filter((n) => !bmeta.some((r) => r.benchmark === n)).map((n) => ({ benchmark: n }) as Record<string, string>)]) {
  const ename = m.benchmark;
  if (ename === chessName || chessHeaders.includes(m)) {
    if (!chess || chess.unit !== 'score' || chess.better !== 'lower' || chessHeaders.length !== 1 ||
        chessHeaders[0] !== m || !chessHeader(m) || unlistedChess.length) continue;
  }
  if (researchHeaders.includes(m) && (researchHeaders.length !== 1 || ename !== researchName ||
      m.source_file !== researchFile || m.score_column !== 'Average score' || Number(m.scale) !== 1 ||
      !m.random_baseline?.trim() || Number(m.random_baseline) !== 0 || Number(m.score_ceiling) !== 1 ||
      m.in_eci !== 'True')) continue;
  let [f, col] = m.source_file && m.score_column ? [m.source_file, m.score_column] : (FILE_GUESS[ename] ?? ['', '']);
  if (excludedEpochFeed(ename, m.source_file || f)) {
    skip('excluded Artificial Analysis feed');
    continue;
  }
  col = epochScoreColumn(ename, col);
  const data = f ? file(f) : null;
  if (terminalHeaders.includes(m)) {
    if (terminalHeaders.length !== 1 || !data) continue;
    expectedTerminal = terminalExpected(m, data);
    if (!expectedTerminal) continue;
  }
  if (ename === chessName) {
    if (!data || !chessData(data, versions, models.flatMap(m => m.epoch ? [m.epoch] : []))) continue;
    chessExpected = data.length;
  }
  if (ename === researchName) {
    if (!data?.length || new Set(data.map(r => r.id)).size !== data.length ||
        data.some(r => !r.id?.trim() || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r['Release date']) ||
          futureSearchScore(r) === undefined ||
          !byGroup.has(meta.get(r['Model version'])?.model_group ?? ''))) continue;
    researchExpected = data.length;
  }
  // Stage ProofBench separately. Missing, partial or ambiguous exports leave
  // the last reviewed copies in place without blocking other benchmarks.
  if (ename === 'ProofBench' || f === proofFile) {
    if (ename !== 'ProofBench' || f !== proofFile || col !== 'Accuracy' || Number(m.scale) !== 1 ||
        !data?.length || proofExpected !== 0) {
      proofExpected = -1;
      continue;
    }
    proofExpected = data.length;
  }
  if (ename === 'LiveBench') {
    // Validate against the dated native rows before any generic model lookup.
    // The export omits ten versions and assigns one 128K result to 4K.
    const shard = readJson<LiveBenchShard>(dataPath('scores', 'rows', 'l.json'));
    let copies;
    try {
      copies = liveBenchCopies(f, col, data ?? [], shard);
    } catch (error) {
      // A new edition or an altered file needs review. Retain the last validated
      // copies without blocking the rest of the twice-daily score refresh.
      const previous = (list: EpochRow[]) => list.filter(r => r[0].startsWith('livebench-1-0-') &&
        r[7] === 'board' && r[8] === 'LiveBench Leaderboard');
      const known = previous(prior.rows), unlisted = previous(prior.others ?? []);
      if (known.length + unlisted.length === 0) throw error;
      rows.push(...known);
      others.push(...unlisted);
      skip('LiveBench needs review, kept the previous copies');
      console.warn('::warning::Epoch LiveBench export needs review. Kept the previous records.');
      continue;
    }
    for (const copy of copies) {
      if (!benchmarks.some(b => b.id === copy.benchmark) || (copy.matched && !models.some(m => m.id === copy.model)))
        throw new Error('Missing catalog entry for ' + copy.benchmark + ' / ' + copy.model);
      (copy.matched ? rows : others).push([copy.benchmark, copy.model, copy.setting, null, copy.score,
        copy.date, copy.metrics, 'board', 'LiveBench Leaderboard']);
      const counts = viaCount.get(copy.benchmark) ?? viaCount.set(copy.benchmark, {}).get(copy.benchmark)!;
      counts.board = (counts.board ?? 0) + 1;
    }
    continue;
  }
  if (!data?.length || !(col in data[0])) {
    skip(`no data: ${ename}`);
    continue;
  }
  const b = ename === chessName ? chess! : benchFor(ename, m.release_date);
  // The first import of a pinned edition also needs its difficulty index.
  byEpoch.set(ename, b);
  const unit = NON_PCT[ename] ?? '%';
  let scale = Number(m.scale || 1);
  if (unit === '%') {
    const raws = data.map((r) => Number(r[col])).filter((v) => Number.isFinite(v));
    if (raws.length && Math.max(...raws) * scale > 1.5) scale /= 100;
  }
  const copies = classic.get(b.id);
  const classicIds = copies && classicModels(b.id, f, col, scale, data, models);
  for (const r of data) {
    const helm = copies && classicSource(b.id, r);
    if (helm && !classicIds) continue;
    if (r['AA model slug'] || Object.values(r).some((v) => /artificial ?analysis/i.test(v))) {
      skip('Artificial Analysis rows');
      continue;
    }
    const raw = Number(r[col]);
    if (r[col] === '' || !Number.isFinite(raw)) continue;
    const claim = epochNamedClaim(ename, f, col, r, data);
    const mm = meta.get(claim?.version ?? r['Model version']);
    if (!mm || (claim && (unit !== '%' || scale !== 1 || mm.model_group !== claim.group ||
        !models.some(model => model.id === claim.model && model.epoch === claim.group)))) {
      skip('unknown model version');
      continue;
    }
    const exact = claim?.model ?? classicIds?.get(r.id);
    const override = exact ? { id: exact } : epochModelOverride(ename, r['Model version']);
    const model = override && 'unmatched' in override ? undefined
      : override && 'id' in override ? models.find((m) => m.id === override.id)
      : modelFor(mm.model_group);
    // A missing exact identity stays unlisted. It must never fall back to Epoch's incorrect group.
    const sourceName = override && 'unmatched' in override ? override.unmatched : r['Model version'];
    const pm = (mm.display_name ?? '').match(new RegExp(`^${mm.model_group.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\((.+)\\)$`));
    const tail = r['Model version'].includes('_') ? r['Model version'].split('_').at(-1)! : '';
    const effort = pm?.[1] ?? (EFFORT.test(tail) ? tail : null) ?? (r['Reasoning effort'] || r['Reasoning level'] || r.Reasoning || null);
    const reported = arcRunSetting(ename, r['Model version'], r.Name ?? '', effort);
    const setting = claim?.setting ?? epochSetting(r['Model version'], reported);
    const harness = claim?.harness ?? ((r.Harness || r.Agent || r.Scaffold || '').trim() || null);
    const value = unit === '%' ? raw * scale * 100 : raw;
    if (unit === '%' && (value < 0 || value > 100.5)) {
      skip('out of range');
      continue;
    }
    const targetId = ename === 'ProofBench'
      ? proofBenchEdition(r, model?.id, proofShard) : epochBenchmarkOverride(ename, r);
    if (ename === 'ProofBench' && !targetId) continue;
    const target = targetId ? benchmarks.find((x) => x.id === targetId) : b;
    if (!target) throw new Error(`Epoch row requires missing benchmark ${targetId}; add its reviewed catalog record first`);
    const { via, from } = provenance(f, r);
    const score = ename === researchName ? futureSearchScore(r)! : Math.round(value * 100) / 100;
    const output: EpochRow = [target.id, model?.id ?? sourceName, setting, harness, score,
      epochReleaseDate(model, (r['Release date'] || mm.date || '').slice(0, 10) || null),
      epochSecondaryMetrics(ename, r), via, from];
    if (ename === terminalName) {
      const copy = model && terminalCopy(r, output, terminalShard);
      if (copy) terminalCopies.push(copy);
      continue;
    }
    if (ename === chessName) {
      if (model && via === 'epoch') chessRuns.push(output);
      continue;
    }
    if (ename === researchName) {
      if (model && target === research && via === 'board') researchCopies.push(output);
      continue;
    }
    if (ename === 'ProofBench') {
      proofCopies.push(output);
      continue;
    }
    if (helm) {
      if (model && via === 'board' && from === 'Stanford HELM') {
        copies.push(output);
        rows.push(output); // Preserve the CSV order among equal model and release keys.
      }
      continue;
    }
    (model ? rows : others).push(output);
    const vc = viaCount.get(target.id) ?? viaCount.set(target.id, {}).get(target.id)!;
    vc[via] = (vc[via] ?? 0) + 1;
  }
  if (ename === researchName || ename === chessName) continue;
  const rb = Number(m.random_baseline || 0);
  const ceil = Number(m.score_ceiling || 1);
  b.unit = unit;
  b.epoch = {
    epoch_name: ename,
    ...(unit === '%' ? { random: Math.round(rb * 10000) / 100, ceiling: Math.round(ceil * 10000) / 100 } : {}),
    runs: f.endsWith('_external.csv') ? 'external' : 'epoch',
    in_eci: m.in_eci === 'True',
  };
  if (ename === 'ForecastBench' || ename === 'BTF-3') b.better = 'lower';
}

for (const [id, incoming] of classic) {
  const matches = (r: EpochRow) => r[0] === id && r[7] === 'board' && r[8] === 'Stanford HELM';
  const known = prior.rows.filter(matches), unlisted = (prior.others ?? []).filter(matches);
  const fresh = !unlisted.length && retainClassic(known, incoming);
  const selected = fresh ? incoming : known;
  if (!fresh) {
    for (let i = rows.length - 1; i >= 0; i--) if (matches(rows[i])) rows.splice(i, 1);
    rows.push(...known);
    others.push(...unlisted);
    skip(id + ' HELM Classic needs review, kept the previous copies');
    console.warn('::warning::Kept prior HELM Classic results for ' + id + '. Check versions and source coverage.');
  }
  const count = viaCount.get(id) ?? {};
  count.board = (count.board ?? 0) + selected.length + unlisted.length;
  viaCount.set(id, count);
}

const priorTerminal = prior.rows.filter(isTerminal);
const otherTerminal = (prior.others ?? []).filter(isTerminal);
if (!otherTerminal.length && expectedTerminal > 0 && expectedTerminal === terminalCopies.length &&
    terminalCopies.every(r => benchmarks.some(b => b.id === r[0]) && models.some(m => m.id === r[1])) &&
    retainsTerminal(priorTerminal, terminalCopies, terminalShard)) {
  rows.push(...terminalCopies);
  for (const copy of terminalCopies) {
    const counts = viaCount.get(copy[0]) ?? {};
    counts[copy[7]] = (counts[copy[7]] ?? 0) + 1;
    viaCount.set(copy[0], counts);
  }
} else {
  if (!priorTerminal.length && !otherTerminal.length) throw new Error('No reviewed Terminal-Bench records to retain');
  rows.push(...priorTerminal);
  others.push(...otherTerminal);
  skip('Terminal-Bench needs review, kept the previous copies');
  console.warn('::warning::Epoch Terminal-Bench export needs review. Kept the previous records.');
}

if (chess && retainsChess(priorChess, chessRuns, chessExpected)) {
  rows.push(...chessRuns);
  chess.epoch = { epoch_name: chessName, runs: 'epoch', in_eci: false };
  viaCount.set(chess.id, { epoch: chessRuns.length });
} else {
  rows.push(...priorChess);
  others.push(...unlistedChess);
  skip('Precision Chess needs review, kept the previous measurements');
  console.warn('::warning::Epoch Precision Chess needs review. No changes to its measurements.');
}

const researchFresh = researchExpected > 0 && researchCopies.length === researchExpected &&
  retainsFutureSearch(knownResearch, researchCopies);
if (researchFresh) {
  rows.push(...researchCopies);
  viaCount.set(researchId, { board: researchCopies.length });
  research.epoch = { epoch_name: researchName, random: 0, ceiling: 1, runs: 'external', in_eci: true };
} else {
  if (!knownResearch.length) throw new Error('No reviewed FutureSearch scores to retain');
  rows.push(...knownResearch);
  skip('FutureSearch needs review, kept the previous copies');
  console.warn('::warning::Epoch FutureSearch export needs review. Kept the previous records.');
}

const isProof = (r: EpochRow) => (r[0] === 'proofbench' || r[0] === 'proofbench-1-1') &&
  r[7] === 'board' && r[8] === proofSource;
const knownProof = prior.rows.filter(isProof);
const unlistedProof = (prior.others ?? []).filter(isProof);
if (proofExpected > 0 && proofCopies.length === proofExpected &&
    new Set(proofCopies.map(r => JSON.stringify(r.slice(0, 4)))).size === proofCopies.length &&
    retainsProofRuns(knownProof, proofCopies)) {
  rows.push(...proofCopies);
  for (const [id] of proofCopies) {
    const counts = viaCount.get(id) ?? {};
    counts.board = (counts.board ?? 0) + 1;
    viaCount.set(id, counts);
  }
} else {
  if (knownProof.length + unlistedProof.length === 0) throw new Error('No reviewed ProofBench scores to retain');
  rows.push(...knownProof);
  skip('ProofBench needs review, kept the previous copies');
  console.warn('::warning::Epoch ProofBench export needs review. Kept both previous editions.');
}
others.push(...unlistedProof);

const difficulty = file('edi_scores.csv') ?? [];
const researchDifficulty = difficulty.filter(r => researchKey(r.benchmark_name));
for (const r of difficulty) {
  if (researchKey(r.benchmark_name)) {
    if (researchFresh && researchDifficulty.length === 1 && r.benchmark_name === researchName &&
        r.edi?.trim() && Number.isFinite(Number(r.edi))) research.edi = Math.round(Number(r.edi) * 100) / 100;
    continue;
  }
  const b = byEpoch.get(r.benchmark_name) ?? benchByKey.get(key(EPOCH_NAME[r.benchmark_name] ?? r.benchmark_name));
  if (b) b.edi = Math.round(Number(r.edi) * 100) / 100;
}
const num = (x: string) => (x === '' ? null : Math.round(Number(x) * 100) / 100);
type Eci = { model: string; eci: number | null; low: number | null; high: number | null };
const eciRows = file('eci_scores.csv');
// keep the last index scores when an export leaves them out
const eci: Eci[] = eciRows
  ? eciRows.map((r) => ({ model: modelFor(r.Model).id, eci: num(r.eci), low: num(r.eci_ci_low), high: num(r.eci_ci_high) }))
  : readJson<{ eci: Eci[] }>(dataPath('scores', 'epoch.json')).eci;

// ---- write ------------------------------------------------------------------------------------------
// a download that unzips to nothing, or a changed export layout, gives few or no rows: never write those over
// the last good data
const lastRows = prior.rows.length;
if (rows.length < lastRows / 2 && !process.argv.includes('--allow-drop')) {
  console.log(`Only ${rows.length} Epoch scores against ${lastRows} last time. Nothing written; rerun with --allow-drop if that is right.`);
  process.exit(1);
}
rows.sort((a, b) => a[0].localeCompare(b[0]) || (a[5] ?? '').localeCompare(b[5] ?? '') || a[1].localeCompare(b[1]));
const out =
  `{\n  "source": "Epoch AI Benchmarking Hub",\n  "url": "https://epoch.ai/benchmarks",\n  "license": "CC BY 4.0",\n  "retrieved": "${today()}",\n` +
  `  "columns": ["benchmark", "model", "setting", "harness", "score", "date", "metrics", "via", "from"],\n  "rows": [\n` +
  rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n') +
  `\n  ],\n  "otherColumns": ["benchmark", "name", "setting", "harness", "score", "date", "metrics", "via", "from"],\n` +
  `  "others": ${JSON.stringify(others)},\n  "eci": [\n` +
  eci
    .sort((a, b) => (b.eci ?? -1) - (a.eci ?? -1))
    .map((e) => `    ${JSON.stringify(e)}`)
    .join(',\n') +
  `\n  ]\n}\n`;
writeFileSync(dataPath('scores', 'epoch.json'), out);
writeJson(dataPath('models.json'), models.sort((a, b) => (a.released ?? '9999').localeCompare(b.released ?? '9999') || a.id.localeCompare(b.id)));
writeJson(dataPath('benchmarks.json'), benchmarks.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase())));
writeJson(dataPath('labs.json'), labs);
console.log(`Wrote ${rows.length} Epoch scores and ${eci.length} index scores. Skipped: ${JSON.stringify(skipped)}`);
// where each benchmark's rows came from: epoch is Epoch's own run, the rest Epoch collected (see epoch-provenance.ts)
const kinds: Via[] = ['epoch', 'board', 'lab', 'paper', 'unknown'];
const total: Partial<Record<Via, number>> = {};
for (const [id, c] of [...viaCount.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  for (const k of kinds) total[k] = (total[k] ?? 0) + (c[k] ?? 0);
  if (!c.epoch) console.log(`  ${id}: ${kinds.filter((k) => c[k]).map((k) => `${c[k]} ${k}`).join(', ')}`);
}
console.log(`Sources: ${kinds.map((k) => `${total[k] ?? 0} ${k}`).join(', ')}`);
