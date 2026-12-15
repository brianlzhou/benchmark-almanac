// Matbench (Materials Project): official classification_scores.json feed.
// Uses matbench_mp_is_metal (106,113 materials), the largest classification task, with balanced accuracy (0 to 1, higher is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://matbench.materialsproject.org/';
const FEED = 'https://matbench.materialsproject.org/static/classification_scores.json';

const measures = {
  accuracy: 'Accuracy', balanced_accuracy: 'Balanced accuracy', f1: 'F1', rocauc: 'Probability ROC AUC',
};
type Measure = keyof typeof measures;
type ScoreBlock = Partial<Record<Measure, { mean: number; min: number; max: number; std: number } | null>>;

interface ClassificationRecord {
  submission?: string;
  results_file?: string;
  algorithm?: string;
  task?: string;
  eligible?: boolean;
  auc_available?: boolean;
  fold_scores?: Record<string, Record<Measure, number | null>>;
  scores?: ScoreBlock;
  stored_scores?: ScoreBlock;
}

const tasks = new Map([
  ['matbench_mp_is_metal', 'Computed metallicity'],
  ['matbench_expt_is_metal', 'Experimental metallicity'],
  ['matbench_glass', 'Metallic glass'],
]);

// The source distinguishes probability ROC AUC from a legacy stored_scores value.
// Only scores and fold_scores contain the current probability measure.
function details(records: ClassificationRecord[], stats: NonNullable<Leaderboard['stats']>) {
  const values: Record<string, number> = {};
  const first = records[0].submission;
  const seen = new Set<string>();
  for (const r of records) {
    const t = r.task!;
    const label = tasks.get(t);
    if (!label || !first || r.submission !== first || seen.has(t) || r.results_file !== first + '/results.json.gz') {
      throw new Error('Inconsistent Matbench submission');
    }
    seen.add(t);
    const folds = Object.entries(r.fold_scores ?? {});
    if (!r.scores || folds.length !== 5 || folds.some(([k]) => !/^fold_[0-4]$/.test(k))) throw new Error('Incomplete Matbench folds');
    for (const key of Object.keys(measures) as Measure[]) {
      const result = r.scores[key];
      if (key === 'rocauc' && r.auc_available === false) {
        if (result != null || folds.some(([, f]) => f[key] != null)) throw new Error('Conflicting Matbench AUC availability');
        continue;
      }
      if (!result || (key === 'rocauc' && !r.auc_available)) throw new Error('Incomplete Matbench results');
      const keep = (suffix: string, text: string, value: number | null) => {
        if (value == null || !Number.isFinite(value) || value < 0 || value > 1) throw new Error('Invalid Matbench score');
        const name = t + ':' + key + ':' + suffix;
        values[name] = value;
        stats[name] = { name: label + ' ' + measures[key] + ' (' + text + ')', unit: 'score',
          ...(suffix === 'std' ? {} : { better: 'higher' as const }) };
      };
      // Three balanced-accuracy means and the headline task's ROC AUC already have fields.
      if (key !== 'balanced_accuracy' && !(t === 'matbench_mp_is_metal' && key === 'rocauc')) {
        keep('mean', 'mean', result.mean);
      }
      keep('min', 'minimum', result.min);
      keep('max', 'maximum', result.max);
      keep('std', 'standard deviation', result.std);
      for (const [fold, sample] of folds) keep(fold, fold.replace('_', ' '), sample[key]);
    }
  }
  return values;
}

const board: Leaderboard = {
  benchmark: 'matbench',
  url: PAGE,
  feed: FEED,
  headline: 'Matbench scores each of its 13 tasks separately, so the headline uses balanced accuracy on matbench_mp_is_metal, the largest classification task.',
  terms: 'Public open-source leaderboard published by the Materials Project (Matbench).',
  notModels: /^Dummy$/i,
  parts: {
    exptIsMetal: { name: 'Experimental metallicity', group: 'Task', unit: 'score', better: 'higher' },
    glass: { name: 'Metallic glass', group: 'Task', unit: 'score', better: 'higher' },
  },
  stats: {
    rocauc: { name: 'ROC AUC', unit: 'score', better: 'higher', note: 'Probability ROC AUC on matbench_mp_is_metal where available.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ records?: ClassificationRecord[] }>(FEED);
    const records = data.records ?? [];
    const links = new Map<string,string>();
    if (!records.length) throw new Error('Matbench classification_scores.json has no records');
    const byAlgo = new Map<string, { mp?: number; mpAuc?: number; expt?: number; glass?: number }>();
    for (const r of records) {
      const algo = r.algorithm?.trim();
      const task = r.task?.trim();
      if (!algo || !task) continue;
      const ba = r.scores?.balanced_accuracy?.mean ?? r.stored_scores?.balanced_accuracy?.mean;
      if (typeof ba !== 'number' || !Number.isFinite(ba)) continue;
      const rec = byAlgo.get(algo) ?? {};
      if (task === 'matbench_mp_is_metal') {
        // These are the exact directory names in the publisher's Full Benchmark Data navigation.
        const id = r.submission;
        if (!id || !/^matbench_v0\.1_[\w.-]+$/.test(id) || r.results_file !== id + '/results.json.gz' || links.has(algo)) {
          throw new Error('Invalid Matbench submission for ' + algo);
        }
        links.set(algo, new URL('Full%20Benchmark%20Data/' + id + '/', PAGE).href);
        rec.mp = ba;
        if (r.eligible) {
          const auc = r.scores?.rocauc?.mean;
          if (typeof auc === 'number' && Number.isFinite(auc)) rec.mpAuc = auc;
        }
      } else if (task === 'matbench_expt_is_metal') {
        rec.expt = ba;
      } else if (task === 'matbench_glass') {
        rec.glass = ba;
      }
      byAlgo.set(algo, rec);
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byAlgo) {
      if (rec.mp === undefined) continue;
      const metrics = details(records.filter(r => r.algorithm?.trim() === model && tasks.has(r.task ?? '')), board.stats!);
      if (rec.mpAuc !== undefined) metrics.rocauc = Number(rec.mpAuc.toFixed(4));
      if (rec.expt !== undefined) metrics.exptIsMetal = Number(rec.expt.toFixed(4));
      if (rec.glass !== undefined) metrics.glass = Number(rec.glass.toFixed(4));
      rows.push({
        model,
        link: links.get(model),
        score: Number(rec.mp.toFixed(4)),
        setting: 'matbench_mp_is_metal',
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`Matbench has only ${rows.length} scored algorithms`);
    return rows;
  },
};

export default board;
