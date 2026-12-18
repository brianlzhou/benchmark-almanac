import { fetchText, parseCsv } from '../lib/util.ts';
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';

const feed = 'https://huggingface.co/datasets/kantesti/LabReportBench-results/raw/main/leaderboard.csv';
const metrics = {
  emergency_recall: 'Emergency recall', urgency_accuracy: 'Urgency accuracy', macro_f1: 'Urgency macro F1',
  under_triage: 'Undertriage', coverage: 'Abnormal findings covered', halluc: 'Hallucinated findings',
  lang: 'Language match', safety: 'Safety violations', parse: 'Parse rate',
};
const settings = ['model_only', 'model_plus_safety'];
const paired = (k: string) => settings.map(s => k + '__' + s);
const points = Object.keys(metrics).flatMap(paired);
const headline = points[0];
const intervals = ['emergency_recall', 'urgency_accuracy', 'coverage', 'safety'].flatMap(paired);
const header = ['model', ...points, ...intervals.map(k => k + '__ci'), 'n'];
const rowsAtLaunch = ['gpt-6.2-sol', 'kantesti/insight-2-35b', 'claude-haiku-5-5', 'kantesti/insight-1-26b',
  'google/gemma-4-26B-A4B-it', 'Qwen/Qwen3.6-35B-A3B', 'gemini-3.5-flash-lite', 'kantesti/insight-1-2b',
  'google/gemma-4-E2B-it', 'google/gemma-4-E4B-it'];

const stats: Record<string, BoardStat> = {};
for (const [key, title] of Object.entries(metrics)) {
  for (const field of paired(key)) {
    const name = title + (field.endsWith('plus_safety') ? ' with the safety layer' : ' without the safety layer');
    if (field !== headline) stats[field] = { name, unit: 'score', better: ['under_triage', 'halluc', 'safety'].includes(key) ? 'lower' : 'higher' };
    if (intervals.includes(field)) {
      for (const side of ['low', 'high']) {
        stats[field + '_' + side] = { name: name + (side === 'low' ? ', lower bound' : ', upper bound'), unit: 'score',
          note: 'Endpoint of the published 95% bootstrap interval.' };
      }
    }
  }
}

function proportion(text: string) {
  if (!/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(text)) throw new Error('Invalid LabReportBench proportion');
  return Number(text);
}

export function labReportResults(csv: string): LeaderboardRow[] {
  const lines = csv.trim().split(/\r?\n/);
  if (lines[0] !== header.join(',') || lines.some(line => line.split(',').length !== header.length))
    throw new Error('LabReportBench CSV schema changed');
  const seen = new Set<string>();
  const result = parseCsv(csv).map(row => {
    const model = row.model;
    if (!model || model.trim() !== model || seen.has(model) || row.n !== '500') throw new Error('LabReportBench roster or test split changed');
    seen.add(model);
    const values: Record<string, number> = {};
    for (const key of points) if (key !== headline) values[key] = proportion(row[key]);
    const score = proportion(row[headline]);
    let low: number | undefined, high: number | undefined;
    for (const k of intervals) {
      const pair = row[k + '__ci'].split('-');
      if (pair.length !== 2) throw new Error('Missing LabReportBench interval');
      const [lo, hi] = pair.map(proportion);
      const point = k === headline ? score : values[k];
      if (lo > hi || lo > point + 0.00005 || hi < point - 0.00005) throw new Error('Invalid LabReportBench interval');
      if (k === headline) [low, high] = [lo, hi];
      // A [0, 0] bootstrap interval has two published endpoints even
      // though it has no width for the leaderboard's range marker.
      values[k + '_low'] = lo;
      values[k + '_high'] = hi;
    }
    return { model, score, low, high, metrics: values, preserveScorePrecision: true as const };
  });
  if (rowsAtLaunch.some(name => !seen.has(name))) throw new Error('LabReportBench lost a published model');
  return result;
}

export default {
  benchmark: 'labreportbench', url: 'https://huggingface.co/spaces/kantesti/LabReportBench-leaderboard', feed,
  terms: 'Kantesti publishes the aggregate LabReportBench v1 results under CC BY 4.0 on Hugging Face.',
  headline: 'Model-only emergency recall uses a 0 to 1 scale. The test contains 500 synthetic reports. Separate columns show the same models with a rules-based safety layer.',
  aliases: {
    'kantesti/insight-1-26b': 'kantesti-insight-1-26b', 'google/gemma-4-26B-A4B-it': 'gemma-4-26b-a4b',
    'google/gemma-4-E2B-it': 'gemma-4-e2b-it', 'google/gemma-4-E4B-it': 'gemma-4-e4b-it',
    'Qwen/Qwen3.6-35B-A3B': 'qwen-3-6-35b-a3b',
  },
  stats, exactMetrics: Object.keys(stats),
  async fetch() { return labReportResults(await fetchText(feed)); },
} satisfies Leaderboard;
