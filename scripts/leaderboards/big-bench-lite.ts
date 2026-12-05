import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { liteRows, type BigBenchScoreFile } from '../lib/boards/big-bench-lite.ts';
const base = 'https://raw.githubusercontent.com/google/BIG-bench/main';
const feed = `${base}/bigbench/bbseqio/bigbench_lite.py`;
const sizes = ['2m', '16m', '53m', '125m', '244m', '422m', '1b', '2b', '4b', '8b', '27b', '128b'];
// The official paper-era files present for every one of the 24 tasks. New runs can be added by filename.
const filenames = [
  ...sizes.flatMap(s => [0, 1].map(t => `scores_BIG-G_${s}_T=${t}.json`)),
  ...['2m', '4b', '8b', '16m', '53m', '125m', '244m', '422m', '1b', '2b'].map(s => `scores_BIG-G-sparse_${s}.json`),
  ...['Small', 'Medium', 'Large', 'XL', '3B', '6B', '13B', '200B'].map(s => `scores_GPT_GPT-3-${s}.json`),
  ...['8b', '64b', '535b'].map(s => `scores_PaLM_${s}.json`),
];
export default {
  benchmark: 'big-bench-lite', url: 'https://github.com/google/BIG-bench#big-bench-lite-leaderboard', feed, static: 'paper',
  terms: 'Google publishes the task manifest and per-task score JSON under Apache 2.0.',
  headline: 'Mean of the 24 official normalized task aggregates, with shot count and decoding temperature kept separate. Only complete task sets qualify.',
  parts: {} as Record<string, string>,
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
    for (const files of results) rows.push(...liteRows(files, tasks));
    return rows;
  },
} satisfies Leaderboard;
