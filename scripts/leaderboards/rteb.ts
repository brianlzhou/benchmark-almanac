// MTEB changed RTEB(beta) to RTEB(v1) without changing the 34 tasks.
// https://github.com/embeddings-benchmark/mteb/pull/6283
// Its summary excludes private tasks, even for entrants who completed all 34.
// https://github.com/embeddings-benchmark/mteb/issues/3934
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import { isDeepStrictEqual } from 'node:util';
import { makeResolver } from '../lib/models.ts';
import { dataPath, fetchText, readJson, today } from '../lib/util.ts';
import { scoreValues } from '../lib/score-precision.ts';

const law = ['AILACasedocs', 'AILAStatutes', 'LegalSummarization', 'LegalQuAD'];
const finance = ['FinanceBenchRetrieval', 'HC3FinanceRetrieval', 'FinQARetrieval'];
const englishCode = ['AppsRetrieval', 'DS1000Retrieval', 'HumanEvalRetrieval', 'MBPPRetrieval',
  'WikiSQLRetrieval', 'FreshStackRetrieval', 'SWEbenchCodeRetrieval'];
const code = [...englishCode, 'SWEBenchPlusPlusRetrieval', 'SWEBenchLiveRetrieval', 'SWEPolyBenchRetrieval', 'SwingBenchRetrieval'];
const health = ['ChatDoctorRetrieval', 'CUREv1'];
const publicTasks = [...law, ...finance, ...code, ...health, 'MIRACLRetrievalHardNegatives'];
const closedCode = ['Code1Retrieval', 'JapaneseCode1Retrieval'];
const closedFinance = [1, 2, 3, 4].map(i => 'EnglishFinance' + i + 'Retrieval');
const closedHealth = ['EnglishHealthcare1Retrieval', 'GermanHealthcare1Retrieval'];
const closedLaw = ['FrenchLegal1Retrieval', 'GermanLegal1Retrieval', 'JapaneseLegal1Retrieval'];
const closedTasks = [...closedCode, ...closedFinance, ...closedHealth, ...closedLaw, 'French1Retrieval', 'German1Retrieval'];
const datasets: Record<string, string> = {
  AILACasedocs: 'mteb/AILA_casedocs', AILAStatutes: 'mteb/AILA_statutes', LegalSummarization: 'mteb/legal_summarization',
  AppsRetrieval: 'CoIR-Retrieval/apps', SWEbenchCodeRetrieval: 'embedding-benchmark/SWEbenchCodeRetrieval',
};

function view(key: string, title: string, tasks: string[], closed: string[], min: number) {
  const name = 'RTEB(' + (key ? key + ', ' : '') + 'v1)';
  const url = 'https://mteb-leaderboard-backend.hf.space/v1/benchmarks/' +
    encodeURIComponent(name).replace('(', '%28').replace(')', '%29') + '/scores';
  return { key: key.toLowerCase() || 'multilingual', title, name, url, tasks, closed, min };
}

// Japanese has no public tasks. A union of these subsets would omit MIRACL.
const main = view('', 'Multilingual', publicTasks, closedTasks, 307);
const subsets = [
  view('Code', 'Code', code, closedCode, 263),
  view('deu', 'German', ['LegalQuAD'], ['German1Retrieval', 'GermanHealthcare1Retrieval', 'GermanLegal1Retrieval'], 240),
  view('eng', 'English', [...law.slice(0, 3), ...finance, ...englishCode, ...health],
    ['Code1Retrieval', ...closedFinance, 'EnglishHealthcare1Retrieval'], 307),
  view('fin', 'Finance', finance, closedFinance, 121),
  view('fra', 'French', ['CUREv1'], ['French1Retrieval', 'FrenchLegal1Retrieval'], 242),
  view('Health', 'Healthcare', health, closedHealth, 245),
  view('Law', 'Legal', law, closedLaw, 271),
];

interface Entry {
  model: { name: string; openWeights?: boolean; license?: string | null; opennessScore?: number };
  rank: number; meanTask: number | null; meanTaskType: null; meanPrivate: null; meanPublic: null;
  btScore: number; btScoreLow: number | null; btScoreHigh: number | null;
  activeParamsB?: number; totalParamsB?: number; maxTokens?: number; embeddingDim?: number; zeroShotPct?: number;
  scoresByTask: Record<string, number | null>; experiments: unknown;
  scoresByTaskType: Record<string, unknown>; scoresByCustomGroup: Record<string, unknown>;
}
interface Feed {
  benchmarkName: string; tasks: string[]; aggregations: string[]; rows: Entry[];
  customGroupings: unknown[]; showZeroShot: boolean;
  tasksMeta: { name: string; mainScore: string; type: string; sourceDataset: string; isPublic: boolean; languages: string[] }[];
}

function check(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new Error('RTEB: review ' + reason);
}
const same = (a: string[], b: string[]) => Array.isArray(a) && a.length === b.length &&
  new Set(a).size === b.length && b.every(x => a.includes(x));
const score = (n: unknown): n is number => typeof n === 'number' && n >= 0 && n <= 1;

// Validate the publisher's means by multiplication. A missing task must leave
// the mean blank, even if a model has enough results to receive a Borda rank.
export function checkRtebScores(row: Omit<Entry, 'model' | 'rank' | 'experiments'>, tasks: string[]) {
  const cells = tasks.map(t => row.scoresByTask[t]).filter(score);
  check(cells.length > 0 && (cells.length === tasks.length
    ? score(row.meanTask) && Math.abs(row.meanTask * cells.length - cells.reduce((a, b) => a + b, 0)) < 1e-10
    : row.meanTask === null), 'public mean');
  check(row.meanPrivate === null && row.meanPublic === null && row.meanTaskType === null &&
    Object.keys(row.scoresByTaskType).length === 0 && Object.keys(row.scoresByCustomGroup).length === 0, 'summary fields');
  check(Number.isFinite(row.btScore) && (tasks.length === 1
    ? row.btScoreLow === null && row.btScoreHigh === null
    : row.btScoreLow !== null && row.btScoreHigh !== null && Number.isFinite(row.btScoreLow) && Number.isFinite(row.btScoreHigh) &&
      row.btScoreLow <= row.btScore && row.btScore <= row.btScoreHigh), 'Bradley–Terry interval');
}

// Compare to the public-task Borda rule. Copy only the source rank.
export function checkRtebRanks(rows: Pick<Entry, 'scoresByTask' | 'rank'>[], tasks: string[]) {
  const points = rows.map(() => 0);
  for (const task of tasks) {
    const indices = rows.map((_, i) => i).filter(i => score(rows[i].scoresByTask[task]))
      .sort((a, b) => rows[b].scoresByTask[task]! - rows[a].scoresByTask[task]!);
    for (let i = 0; i < indices.length;) {
      let end = i + 1;
      while (end < indices.length && rows[indices[end]].scoresByTask[task] === rows[indices[i]].scoresByTask[task]) end++;
      const pointsForTie = rows.length - (i + 1 + end) / 2;
      while (i < end) points[indices[i++]] += pointsForTie;
    }
  }
  const order = [...points].sort((a, b) => b - a);
  const ranks = new Map<number, number>();
  order.forEach((x, i) => { if (!ranks.has(x)) ranks.set(x, i + 1); });
  check(rows.every((r, i) => r.rank === ranks.get(points[i])), 'public Borda ranks');
}

function readView(spec: typeof main, body: string) {
  const data = JSON.parse(body) as Feed;
  const tasks = [...spec.tasks, ...spec.closed];
  check(data.benchmarkName === spec.name && same(data.aggregations, ['mean_task']) &&
    data.customGroupings.length === 0 && data.showZeroShot === false &&
    same(data.tasks, tasks) && same(data.tasksMeta.map(t => t.name), tasks), spec.name + ' scope');
  for (const t of data.tasksMeta) {
    const open = spec.tasks.includes(t.name);
    const dataset = datasets[t.name] ?? (open ? 'mteb/' : 'mteb-private/') + t.name;
    check(t.type === 'Retrieval' && t.isPublic === open && t.mainScore === 'ndcg_at_10' &&
      t.sourceDataset === dataset, spec.name + ' task metadata');
    if (t.name === 'CUREv1') check(same(t.languages, spec.key === 'eng' ? ['English'] :
      spec.key === 'fra' ? ['English', 'French'] : ['English', 'French', 'Spanish']), 'CUREv1 language scope');
  }
  const entries = new Map<string, Entry>();
  check(Array.isArray(data.rows) && data.rows.length >= spec.min, spec.name + ' coverage');
  for (const r of data.rows) {
    const label = r.model.name;
    check(typeof label === 'string' && label.trim() && label.trim() === label &&
      !entries.has(label) && r.experiments === null, spec.name + ' configuration');
    check(Object.entries(r.scoresByTask).every(([name, value]) =>
      tasks.includes(name) && (value === null || score(value))), spec.name + ' task scores');
    checkRtebScores(r, spec.tasks);
    entries.set(label, r);
  }
  checkRtebRanks(data.rows, spec.tasks);
  return entries;
}

// https://github.com/embeddings-benchmark/results/pull/957 includes all 11 English
// splits. The multilingual and healthcare views have no CUREv1 score for this entry.
const polaris = 'Qdrant/polaris-embed-base-en-v1';
const englishCure = 0.5195990909090908;

export function rtebScoresAgree(view: string, task: string, label: string,
  local: number | null | undefined, full: number | null | undefined) {
  if (task === 'CUREv1' && (view === 'eng' || view === 'fra')) {
    if (view === 'eng' && label === polaris && full == null) return local === englishCure;
    return score(local) === score(full);
  }
  return (local ?? null) === (full ?? null);
}

const stat = (name: string, definition: string, unit: string, better: 'lower' | null = null): MeasureColumn =>
  ({ name, definition, unit, kind: 'stat', better });
const result = (name: string, definition: string, unit = 'nDCG@10'): MeasureColumn =>
  ({ name, definition, unit, kind: 'score', better: 'higher' });

function table(spec: typeof main, entries: Map<string, Entry>, retrieved: string, reference: Map<string, Entry>): MeasureTable {
  const isMain = spec === main, single = spec.tasks.length === 1;
  const localized = spec.key === 'eng' || spec.key === 'fra';
  // The multilingual table is the reference for shared task values. English
  // and French use different CUREv1 slices. A one-task mean is the task score.
  if (!isMain) {
    for (const [label, ref] of reference) {
      const row = entries.get(label);
      check(!!row === spec.tasks.some(t => score(ref.scoresByTask[t])), spec.name + ' roster');
      if (!row) continue;
      for (const t of spec.tasks) {
        check(rtebScoresAgree(spec.key, t, label, row.scoresByTask[t], ref.scoresByTask[t]),
          spec.name + ' shared tasks');
      }
    }
    check([...entries.keys()].every(label => reference.has(label)), spec.name + ' label');
  }
  if (spec.key === 'eng') check(entries.has(polaris), 'missing Polaris English submission');
  const extra = isMain ? spec.tasks : spec.key === 'eng' ? ['CUREv1'] : [];
  const columns = [
    stat('Borda rank', 'Rank by Borda points across public tasks. Missing scores earn no points.', 'rank', 'lower'),
    result(single ? spec.tasks[0] + ' · public mean' : 'Public mean',
      'MTEB reports a mean only for systems with every public task score in this view.'),
    result('Bradley–Terry rating', 'MTEB compares systems within this view using public results.', 'rating'),
    ...(single ? [] : [
      stat('Lower bound', 'Lower bound of the 95% bootstrap interval for the rating.', 'rating'),
      stat('Upper bound', 'Upper bound of the 95% bootstrap interval for the rating.', 'rating'),
    ]),
    ...extra.map(task => result(task, 'Public task score for ' + task + ' in the ' + spec.title + ' view.')),
  ];
  const rows = [...entries.values()].map(r => ({
    label: r.model.name,
    values: [r.rank, r.meanTask, r.btScore, ...(single ? [] : [r.btScoreLow, r.btScoreHigh]),
      ...extra.map(t => r.scoresByTask[t] ?? null)],
  }));
  const scope = single ? 'one public task' : spec.tasks.length + ' public tasks';
  return {
    key: 'rteb-v1-' + spec.key, title: 'RTEB v1 · ' + spec.title + ' · public tasks', source: spec.url, retrieved,
    locator: spec.name + ' · rank, meanTask, btScore' + (single ? '' : ' and its bounds') + (extra.length ? ', scoresByTask' : ''),
    condition: 'MTEB uses ' + scope + ' for this view. The rank and rating include partial submissions. Task scores and means range from 0 to 1.',
    note: isMain ? 'This table includes the original systems at full precision for comparison. The beta leaderboard uses percentages.' :
      single ? 'The public mean equals the sole public task score.' :
      (localized ? 'CUREv1 uses the English slice here. ' : '') + 'See Multilingual for the shared task scores. This view uses ' + spec.tasks.join(', ') + '.' +
      (spec.key === 'eng' ? ' Qdrant used CUREv1 to select the Polaris checkpoint. Its submission covers only the English splits of CUREv1.' : ''),
    columns, rows,
  };
}

// Keep the existing setting for the five beta submissions. It identifies
// coverage, not the divisor of meanTask. No other submission gets a beta label.
const beta = 'RTEB beta, all tasks';
const betaNames = [
  'codefuse-ai/F2LLM-v2-80M', 'intfloat/multilingual-e5-small', 'mteb/baseline-bm25s',
  'sentence-transformers/static-similarity-mrl-multilingual-v1', 'minishlab/potion-multilingual-128M',
];
type Stored = [string, string, string, null, number, string | null, null, null,
  Record<string, number>, { open?: boolean; license?: string; params?: number }?];
const key = (task: string) => task[0].toLowerCase() + task.slice(1);
function headlineRows(all: Map<string, Entry>, resolve: (name: string) => string | undefined) {
  const previous = readJson<{ rows: Stored[]; others: Stored[] }>(dataPath('scores', 'rows', 'r.json'));
  const prior = new Map<string, Stored>();
  for (const [prefix, rows] of [['', previous.rows], ['~', previous.others]] as const) {
    for (const row of rows) {
      if (row[0] !== 'rteb') continue;
      const id = prefix + row[1];
      check(!prior.has(id) && row[2] === beta && row[3] === null, 'stored identities');
      prior.set(id, row);
    }
  }
  check(prior.size === betaNames.length, 'original beta submissions');
  const rows: LeaderboardRow[] = [];
  // Future entrants can appear in the public tables. Even a completed v1
  // submission has no mean for all 34 tasks to put on the original board.
  for (const model of betaNames) {
    const r = all.get(model);
    const id = resolve(model) ?? '~' + model;
    const old = prior.get(id);
    check(r && old && r.meanTask !== null && closedTasks.every(t => score(r.scoresByTask[t])),
      'missing beta submission for ' + model);
    const metrics: Record<string, number> = {};
    for (const [task, value] of Object.entries(r.scoresByTask)) {
      if (score(value)) metrics[key(task)] = value * 100;
    }
    for (const [name, v] of Object.entries({
      activeParamsB: r.activeParamsB, maxTokens: r.maxTokens, embeddingDim: r.embeddingDim,
      zeroShotPct: r.zeroShotPct, opennessScore: r.model.opennessScore,
    })) if (typeof v === 'number' && Number.isFinite(v) && v >= 0) metrics[name] = v;
    const row: LeaderboardRow = {
      model, setting: old[2], score: r.meanTask * 100, metrics, params: r.totalParamsB ?? undefined,
      open: r.model.openWeights ?? undefined, license: r.model.license || undefined,
    };
    const values = scoreValues(row, false);
    check(old[4] === values.score && isDeepStrictEqual(old[8], values.metrics) &&
      old[9]?.open === row.open && old[9]?.license === row.license &&
      old[9]?.params === (row.params && row.params > 0 ? Number(row.params.toPrecision(4)) : undefined),
      'stored measurements for ' + model);
    // The API returns its task map in a different order across runs.
    row.metrics = Object.fromEntries(Object.keys(old[8]).map(k => [k, metrics[k]]));
    prior.delete(id);
    rows.push(row);
  }
  check(!prior.size, 'missing previous submissions');
  return rows;
}

export async function rtebSnapshot(read: (url: string) => Promise<string>, resolve: (name: string) => string | undefined, retrieved: string) {
  const all = readView(main, await read(main.url));
  const rows = headlineRows(all, resolve);
  const tables = [table(main, all, retrieved, all)];
  for (const spec of subsets) {
    const entries = readView(spec, await read(spec.url));
    tables.push(table(spec, entries, retrieved, all));
  }
  return { rows, tables: { rteb: tables } };
}

const board: Leaderboard = {
  benchmark: 'rteb', url: 'https://huggingface.co/spaces/mteb/leaderboard', feed: main.url,
  terms: 'The authors publish this public results feed; no separate score-reuse license is stated, and attribution remains with the authors.',
  headline: 'These five beta entries reported results on all 34 tasks. MTEB’s mean nDCG@10 covers 21 public tasks. We show that mean as a percentage.',
  headlineFromFeed: true,
  stats: {
    activeParamsB: { name: 'Active parameters', unit: 'billions' }, maxTokens: { name: 'Maximum context tokens', unit: 'tokens' },
    embeddingDim: { name: 'Embedding dimensions', unit: 'count' }, zeroShotPct: { name: 'Zero-shot percentage', unit: '%' },
    opennessScore: { name: 'Openness score', unit: 'score', better: 'higher' },
  },
  async fetchWithTables(resolve, retrieved) {
    let first = true;
    const snapshot = await rtebSnapshot(async url => {
      if (!first) await new Promise(done => setTimeout(done, 1200));
      first = false;
      return fetchText(url, { redirect: 'error' }, 1);
    }, resolve, retrieved);
    this.parts = Object.fromEntries([...publicTasks, ...closedTasks].map(name => [key(name), { name, group: 'Task' }]));
    return snapshot;
  },
  async fetch() {
    const resolve = makeResolver({});
    return (await this.fetchWithTables!(name => resolve(name)?.id, today())).rows;
  },
};
export default board;
