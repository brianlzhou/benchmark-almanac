import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { value, checked } from '../lib/boards/project-site-tables.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://raw.githubusercontent.com/aryaniyaps/lamina/main/benchmarks/lb6/pilot/publication/local-v3-issue18-rewardkit-median.md';

const tasks = [
  ['dev-loan-library', 'loan', 'Borrowing things among neighbors'],
  ['dev-review-room', 'review', 'Lightweight document review'],
  ['dev-simple-list', 'list', 'A tiny household list'],
  ['dev-toggle-preference', 'toggle', 'One-sided preference toggle'],
];
const measures = [
  ['Seed1', 'Seed 1'], ['Seed2', 'Seed 2'], ['Seed3', 'Seed 3'],
  ['Min', 'Minimum'], ['Max', 'Maximum'], ['Range', 'Range'],
];

const board: Leaderboard = {
  benchmark: 'lamina-product-bench', url: 'https://lamina.dev/benchmarks', feed, static: 'paper',
  terms: 'The authors publish the July 2026 pilot results in the public Lamina repository and on their benchmark page. Their terms apply.',
  headline: 'The July 2026 development pilot reports the mean of four task medians. GPT-5.5 scored three runs of each workflow per task with RewardKit.',
  harnesses: 'system',
  parts: Object.fromEntries(tasks.map(([, key, label]) => [key, label])),
  stats: Object.fromEntries(tasks.flatMap(([id, key]) => measures.map(([suffix, label]) => [
    key + suffix, { name: id + ' · ' + label, unit: 'score', ...(suffix === 'Range' ? {} : { better: 'higher' }) },
  ]))),
  async fetch() {
    const report = await fetchText(feed);
    const page = await fetchText(board.url);
    const summary = page.match(/Aggregate arm scores: direct ([\d.]+), plan-first ([\d.]+), Lamina ([\d.]+)\. Protocol/);
    if (!summary || !page.includes('Cursor CLI with Composer 2.5') || !page.includes('July 25, 2026') ||
        !report.includes('12/12') || !report.includes('rewardkit_llm_judge_v3') || !report.includes('openai/gpt-5.5'))
      throw new Error('Check Lamina pilot protocol');
    const means = report.split('**Means (median matrix):**')[1]?.split('\n')[0];
    const spread = markdownTables(report).filter((t) => t[0].join('|') === 'Task|Arm|seed1|seed2|seed3|median|min|max|range');
    if (!means || spread.length !== 1 || spread[0].length !== 13) throw new Error('Check the pilot median matrix');
    const scores = new Map([...means.matchAll(/(lamina|plan|direct) \*\*([\d.]+)\*\*/g)].map((m) => [m[1], value(m[2])]));
    return checked(['direct', 'plan', 'lamina'].map((arm, i) => {
      const score = scores.get(arm);
      if (score == null || score.toFixed(3) !== summary[i + 1]) throw new Error('Pilot means disagree for ' + arm);
      const metrics: Record<string, number> = {};
      for (const [id, key] of tasks) {
        const cells = spread[0].filter((row) => row[0] === id && row[1] === arm);
        if (cells.length !== 1 || cells[0].length !== 9) throw new Error('Missing task ' + id + ' for ' + arm);
        metrics[key] = value(cells[0][5]);
        measures.forEach(([suffix], j) => { metrics[key + suffix] = value(cells[0][j < 3 ? j + 2 : j + 3]); });
      }
      return { model: 'Composer 2.5', score, harness: 'Cursor CLI', trials: 3,
        setting: ['Direct agent', 'Plan-first agent', 'Lamina agent'][i], metrics };
    }), 0, 1);
  },
};
export default board;
