// MTEB returns a null score for partial submissions. Only a published, complete mean goes in a
// headline. Compare it to the underlying cells to detect changed or incomplete aggregations.
import type { BoardPart, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { MTEB_MODEL_STATS } from '../../leaderboards/aila-statute-retrieval.ts';
import { fetchJson } from '../util.ts';
import { verifyRows } from './lb-w4-hf-util.ts';

const api = 'https://mteb-leaderboard-backend.hf.space/v1/';
const site = 'https://leaderboard.mteb.org/';
const terms = 'MTEB publishes its results under CC0 1.0 at https://huggingface.co/datasets/mteb/results. The public API allows crawling.';
const stats = {
  ...MTEB_MODEL_STATS,
  openness: { name: 'MTEB openness score', unit: 'score', better: 'higher' },
} as const;

interface Model {
  name: string;
  url?: string | null;
  modelType?: string | null;
  openWeights?: boolean | null;
  license?: string | null;
  totalParamsB?: number | null;
  activeParamsB?: number | null;
  embeddingDim?: number | null;
  maxTokens?: number | null;
  memoryUsageMb?: number | null;
  opennessScore?: number | null;
}

function entry(m: Model, score: number, metrics: Record<string, number>, setting?: string): LeaderboardRow {
  for (const key of Object.keys(MTEB_MODEL_STATS) as (keyof typeof MTEB_MODEL_STATS)[]) {
    const value = m[key];
    if (value != null && Number.isFinite(value) && value > 0) metrics[key] = value;
  }
  if (m.opennessScore != null && m.opennessScore >= 0) metrics.openness = m.opennessScore;
  // SONAR is Meta's encoder, not Perplexity's Sonar. Preserve the preview label on the Gemini model.
  const model = m.name === 'facebook/SONAR' ? m.name + ' (Meta sentence embeddings)'
    : m.name === 'google/gemini-embedding-2-preview' ? m.name + ' (preview checkpoint)' : m.name;
  return {
    model, score, setting, metrics,
    open: m.openWeights ?? undefined, license: m.license || undefined,
    params: m.totalParamsB && m.totalParamsB > 0 ? m.totalParamsB : undefined, link: m.url || undefined,
  };
}

function validateMean(score: number, cells: number[], name: string) {
  if (!Number.isFinite(score) || !cells.length || !cells.every((v) => Number.isFinite(v) && Math.abs(v) <= 1) ||
      Math.abs(score - cells.reduce((sum, x) => sum + x, 0) / cells.length) > 1e-5) {
    throw new Error('MTEB: inconsistent score for ' + name);
  }
}

function repeated(rows: { model: Model }[]) {
  const names = new Set<string>();
  const repeats = new Set<string>();
  for (const { model } of rows) {
    if (names.has(model.name)) repeats.add(model.name);
    names.add(model.name);
  }
  return (m: Model) => repeats.has(m.name) ? m.modelType || undefined : undefined;
}

interface Task {
  task: { name: string; mainScore: string; sourceDataset: string };
  subsets: string[];
  splits: string[];
  rows: {
    model: Model;
    score: number | null;
    subsetScores: Record<string, Record<string, number>>;
    trainedOn: boolean | null;
  }[];
}

interface TaskOptions {
  benchmark: string;
  name: string;
  dataset: string;
  metric: string;
  unit: '%' | 'score';
  headline: string;
  minRows: number;
  preserveScorePrecision?: boolean;
  splits?: string[];
  subsets?: string[];
  /** A second, explicitly named evaluation of the same task, not another independent task. */
  zeroShot?: { name: string; dataset: string; minRows: number };
}

function sameSet(a: string[], b: string[]) {
  return a.length === b.length && new Set(a).size === b.length && b.every((x) => a.includes(x));
}

function partName(subset: string, split: string, multilingual: boolean, severalSplits: boolean): BoardPart {
  const label = split.startsWith('test') ? 'Test' : 'Validation';
  if (!multilingual) return { name: label, group: 'Split' };
  const languages = new Intl.DisplayNames('en', { type: 'language' });
  const language = subset.split('-').map((code) => languages.of(code) ?? code).join(' to ');
  return { name: language, group: severalSplits ? label : subset.includes('-') ? 'Language pair' : 'Language' };
}

export function mtebTask(spec: TaskOptions): Leaderboard {
  const feed = (name: string) => api + 'tasks/' + encodeURIComponent(name) + '/scores';
  const subsets = spec.subsets ?? ['default'];
  const splits = spec.splits ?? ['test'];
  const parts: Record<string, BoardPart> = {};
  const cells = subsets.flatMap((subset) => splits.map((split) => {
    const key = [subset, split].filter((s) => s !== 'default').join('_').replace(/[.-]/g, '_');
    if (splits.length * subsets.length > 1) {
      parts[key] = partName(subset, split, subsets.length > 1, splits.length > 1);
    }
    return { subset, split, key };
  }));
  async function read(name: string, dataset: string, minimum: number, zeroShot: boolean) {
    const data = await fetchJson<Task>(feed(name));
    if (data.task.name !== name || data.task.mainScore !== spec.metric || data.task.sourceDataset !== dataset ||
        !sameSet(data.subsets, subsets) || !sameSet(data.splits, splits)) throw new Error('MTEB: task changed for ' + name);
    const setting = repeated(data.rows);
    const rows: LeaderboardRow[] = [];
    const scale = spec.unit === '%' ? 100 : 1;
    for (const r of data.rows) {
      if (r.score === null) continue;
      const values = cells.map(({ subset, split }) => r.subsetScores[subset]?.[split]);
      validateMean(r.score, values, r.model.name);
      if (values.some((v) => v < 0) && spec.metric !== 'cosine_spearman') throw new Error('MTEB: negative ' + spec.metric);
      const metrics: Record<string, number> = {};
      if (cells.length > 1) cells.forEach(({ key }, i) => { metrics[key] = values[i] * scale; });
      if (typeof r.trainedOn === 'boolean') metrics.trainedOn = Number(r.trainedOn);
      const mode = spec.zeroShot ? (zeroShot ? 'Zero-shot' : 'Classification probe') : undefined;
      const row = entry(r.model, r.score * scale, metrics, [mode, setting(r.model)].filter(Boolean).join(', ') || undefined);
      if (spec.preserveScorePrecision) row.preserveScorePrecision = true;
      rows.push(row);
    }
    return verifyRows(rows, minimum, name);
  }
  return {
    benchmark: spec.benchmark, headline: spec.headline, host: 'MTEB', terms,
    url: site + 'tasks/' + encodeURIComponent(spec.name), feed: feed(spec.name),
    parts,
    stats: {
      ...stats,
      trainedOn: { name: 'Training overlap', unit: 'count', note: 'MTEB marks a model trained on this task with 1 and a model trained without it with 0. Missing values indicate unknown overlap.' },
    },
    async fetch() {
      const rows = await read(spec.name, spec.dataset, spec.minRows, false);
      const z = spec.zeroShot;
      if (z) rows.push(...await read(z.name, z.dataset, z.minRows, true));
      return rows;
    },
  };
}

interface Suite {
  benchmarkName: string;
  tasks: string[];
  taskTypes: string[];
  rows: {
    model: Model;
    meanTask: number | null;
    meanTaskType: number | null;
    scoresByTask: Record<string, number>;
    scoresByTaskType: Record<string, number>;
    btScore: number | null;
    btScoreLow: number | null;
    btScoreHigh: number | null;
    zeroShotPct: number | null;
  }[];
}

export function mtebSuite(benchmark: string, name: string, slug: string | null, tasks: string[], minRows: number): Leaderboard {
  const feed = api + 'benchmarks/' + encodeURIComponent(name) + '/scores';
  const board: Leaderboard = {
    // The website only lists the retired 28-task Scandinavian v1. Link its replacement directly.
    benchmark, feed, url: slug ? site + 'benchmark/' + slug : feed, host: 'MTEB', terms,
    headline: 'Mean score across all ' + tasks.length + ' tasks in ' + name + ', on the original scale.',
    stats: {
      ...stats,
      typeMean: { name: 'Mean across task types', unit: 'score', better: 'higher' },
      btScore: { name: 'Bradley-Terry score', unit: 'rating', better: 'higher' },
      btScoreLow: { name: 'Bradley-Terry lower bound', unit: 'rating' },
      btScoreHigh: { name: 'Bradley-Terry upper bound', unit: 'rating' },
      zeroShotPct: { name: 'Zero-shot share', unit: '%', note: 'Percentage of tasks MTEB marks as zero-shot.' },
    },
    async fetch() {
      const data = await fetchJson<Suite>(feed);
      if (data.benchmarkName !== name || !sameSet(data.tasks, tasks)) throw new Error('MTEB: suite changed for ' + name);
      const groups = data.taskTypes.length > 1 ? data.taskTypes : [];
      board.parts = Object.fromEntries([
        ...tasks.map((task) => [task, { name: task.replace(/^JinaVDR/, ''), group: 'Task' }]),
        ...groups.map((type) => ['type_' + type, { name: type, group: 'Task type' }]),
      ]);
      const setting = repeated(data.rows);
      const rows: LeaderboardRow[] = [];
      for (const r of data.rows) {
        if (r.meanTask === null) continue;
        const metrics: Record<string, number> = {};
        const values = tasks.map((key) => (metrics[key] = r.scoresByTask[key]));
        validateMean(r.meanTask, values, r.model.name);
        for (const group of groups) {
          const v = r.scoresByTaskType[group];
          if (!Number.isFinite(v)) throw new Error('MTEB: incomplete task type for ' + r.model.name);
          metrics['type_' + group] = v;
        }
        if (r.meanTaskType != null && groups.length > 1) metrics.typeMean = r.meanTaskType;
        for (const key of ['btScore', 'btScoreLow', 'btScoreHigh'] as const) {
          const v = r[key];
          if (v != null && Number.isFinite(v)) metrics[key] = v;
        }
        if (r.zeroShotPct != null && r.zeroShotPct >= 0) metrics.zeroShotPct = r.zeroShotPct;
        rows.push(entry(r.model, r.meanTask, metrics, setting(r.model)));
      }
      return verifyRows(rows, minRows, name);
    },
  };
  return board;
}
