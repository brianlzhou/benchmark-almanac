import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { liteRows, type BigBenchScoreFile } from '../lib/boards/big-bench-lite.ts';
const base = 'https://raw.githubusercontent.com/google/BIG-bench/main';
const feed = `${base}/bigbench/bbseqio/bigbench_lite.py`;
const sizes = ['2m', '16m', '53m', '125m', '244m', '422m', '1b', '2b', '4b', '8b', '27b', '128b'];
const labels = {
  calibration_multiple_choice_brier_score: 'Multiple-choice calibration Brier score',
  multiple_choice_grade: 'Multiple-choice grade',
  macro_f1: 'Macro F1',
  exact_str_match: 'Exact string match',
  bleu: 'BLEU',
  rouge1: 'ROUGE-1',
  rouge2: 'ROUGE-2',
  rougeLsum: 'ROUGE-Lsum',
  bleurt: 'BLEURT',
  case_insensitive_str_match: 'Case-insensitive string match',
  numeric_match_with_0_1_relative_error: 'Numeric match with 0.1 relative error',
  sequence_f1: 'Sequence F1',
  expected_calibration_error: 'Expected calibration error',
  weighted_probabilities: 'Weighted probabilities',
  log_likelihood: 'Log likelihood',
  log_likelihood_per_char: 'Log likelihood per character',
  log_likelihood_per_word: 'Log likelihood per word',
  weighted_log_probabilities: 'Weighted log probabilities',
};
// Keep these scores in the source units. Some tasks report multiple statistics, others only one.
function addStatistics(files: BigBenchScoreFile[], rows: LeaderboardRow[], stats: NonNullable<Leaderboard['stats']>) {
  for (const row of rows) {
    const match = /^(\d+)-shot(?:, temperature .+)?$/.exec(row.setting ?? '');
    if (!match || !row.metrics) throw new Error('Missing BIG-bench Lite shot count or task scores');
    const shot = Number(match[1]);
    for (const file of files) {
      const task = file.task.task_name;
      const entries = file.scores.filter(s => s.subtask_description === task && s.number_of_shots === shot);
      if (entries.length !== 1 || file.model.decoding_params?.temperature !== files[0].model.decoding_params?.temperature) {
        throw new Error('Inconsistent BIG-bench Lite configuration');
      }
      const scores = entries[0].score_dict;
      for (const [field, label] of Object.entries(labels)) {
        const value = scores[field];
        if (value == null) continue;
        if (!Number.isFinite(value)) throw new Error('Invalid BIG-bench Lite score ' + field);
        const key = field + ':' + task;
        row.metrics[key] = value;
        stats[key] = { name: label + ' (' + task.replace(/_/g, ' ') + ')', unit: 'score',
          note: 'Raw task statistic from score_dict, in the publisher’s units. The task part uses normalized_aggregate_score.' };
      }
    }
  }
}
// The official paper-era files present for every one of the 24 tasks. New runs can be added by filename.
const filenames = [
  ...sizes.flatMap(s => [0, 1].map(t => `scores_BIG-G_${s}_T=${t}.json`)),
  ...['2m', '4b', '8b', '16m', '53m', '125m', '244m', '422m', '1b', '2b'].map(s => `scores_BIG-G-sparse_${s}.json`),
  ...['Small', 'Medium', 'Large', 'XL', '3B', '6B', '13B', '200B'].map(s => `scores_GPT_GPT-3-${s}.json`),
  ...['8b', '64b', '535b'].map(s => `scores_PaLM_${s}.json`),
];
export default {
  benchmark: 'big-bench-lite', url: 'https://github.com/google/BIG-bench#big-bench-lite-leaderboard', feed, static: 'paper',
  // Official BIG-bench score JSON metadata identifies GPT-3 Medium (350M), XL (1.3B), 6B, and PaLM 64b (62.5B) / 535b (540B).
  aliases: {
    'GPT GPT-3 Medium': 'gpt-3-medium',
    'GPT GPT-3 XL': 'gpt-3-xl-babbage',
    'GPT GPT-3 6B': 'gpt-3-6-7b',
    'PaLM 64b': 'palm-62b',
    'PaLM 535b': 'palm-540b',
  },
  terms: 'Google publishes the task manifest and per-task score JSON under Apache 2.0.',
  headline: 'Mean of the 24 official normalized task aggregates, with shot count and decoding temperature kept separate. Only complete task sets qualify.',
  parts: {} as Record<string, string>,
  stats: {} as NonNullable<Leaderboard['stats']>,
  async fetch() {
    const manifest = await fetchText(feed);
    const tasks = [...manifest.matchAll(/^\s+'([a-z0-9_]+)',?$/gm)].map(m => m[1]);
    if (tasks.length !== 24 || new Set(tasks).size !== 24) throw new Error('BIG-bench Lite manifest changed');
    for (const task of tasks) this.parts![task] = task.replace(/_/g, ' ');
    const rows: LeaderboardRow[] = [];
    // Bound network concurrency across the whole import, not once per model.
    const jobs = filenames.flatMap((file, model) => tasks.map(task => ({ model, url: `${base}/bigbench/benchmark_tasks/${task}/results/${file}` })));
    const results: BigBenchScoreFile[][] = filenames.map(() => []);
    let cursor = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (cursor < jobs.length) {
        const job = jobs[cursor++];
        results[job.model].push(JSON.parse(await fetchText(job.url, {}, 1)) as BigBenchScoreFile);
      }
    }));
    for (const files of results) {
      const complete = liteRows(files, tasks);
      addStatistics(files, complete, this.stats!);
      rows.push(...complete);
    }
    return rows;
  },
} satisfies Leaderboard;
