// The Space also stores three similarly named Mobile-MMLU Pro files.
// Only leaderboard.csv covers all 16,186 questions of the original task.
import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/MBZUAI-LLM/Mobile-MMLU-Challenge';
const feed = url + '/raw/main/leaderboard.csv';
const board: Leaderboard = {
  benchmark: 'mobile-mmlu', url, feed,
  terms: 'MBZUAI publishes the Mobile-MMLU Challenge CSV in a public Hugging Face Space with no separate score license.',
  headline: 'Overall accuracy on all 16,186 Mobile-MMLU questions.',
  stats: {
    correct: { name: 'Correct predictions', unit: 'count', better: 'higher' },
    total: { name: 'Questions', unit: 'count' },
  },
  async fetch() {
    const rows = parseCsv(await fetchText(feed)).map(r => {
      const model = r['Model Name'].trim();
      const score = +r['Overall Accuracy'];
      const correct = +r['Correct Predictions'];
      const total = +r['Total Questions'];
      const date = r.Timestamp?.slice(0, 10);
      if (!r['Overall Accuracy']?.trim() || !r['Correct Predictions']?.trim() || !Number.isInteger(correct) ||
          total !== 16186 || !(score >= 0 && score <= 100) || Math.abs(correct / total * 100 - score) > 0.051 ||
          !/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error('Mobile-MMLU: invalid result for ' + model);
      return { model, score, date, submitter: r['Team Name']?.trim() || undefined, metrics: { correct, total } };
    });
    return verifyRows(rows, 22, 'Mobile-MMLU');
  },
};
export default board;
