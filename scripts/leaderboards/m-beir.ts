// M-BEIR Table 2. All eleven columns use the same 5.6M candidate pool.
// Copy the printed Average and UniIR deltas. Rounding makes subtraction unreliable.
import type { Leaderboard, BoardPart, BoardStat } from './types.ts';
import { checkChart } from '../lib/boards/transcribed-github-chart.ts';

const feed = 'https://tiger-ai-lab.github.io/UniIR/static/images/Table2.png';
const digest = 'c22772b6d532c50ebcf52dfd509f35290aad6ddce0800e8786afc636f1cb3326';
const variants = ['CLIP-SF', 'CLIP-FF', 'BLIP-SF', 'BLIP-FF', 'BLIP-FF, 384'];
const models = ['BLIP2', ...variants.map(v => 'Multi-task (' + v + ')'), ...variants.map(v => 'UniIR (' + v + ')')];
const tasks = [
  'Text to image', 'Text to text', 'Text to image and text', 'Image to text',
  'Image to image', 'Image and text to text', 'Image and text to image', 'Image and text to image and text',
];
// Task, dataset, eleven published recall scores, five instruction-tuning differences.
const data: [number, string, number[], number[]][] = [
  [1, 'VisualNews', [0, 12.7, 8.8, 5.0, 8.3, 10.5, 42.6, 28.8, 20.9, 23.0, 26.5], [29.9, 20.0, 15.8, 14.8, 16.0]],
  [1, 'MSCOCO', [0, 27.3, 24.6, 22.9, 27.7, 35.2, 77.9, 74.7, 71.6, 75.6, 75.7], [50.6, 50.1, 48.7, 47.8, 40.4]],
  [1, 'Fashion200K', [0, 5.9, 5.9, 5.7, 9.0, 13.1, 17.8, 15.5, 24.3, 25.4, 26.7], [11.9, 9.7, 18.6, 16.4, 13.6]],
  [2, 'WebQA', [35.2, 82.3, 67.9, 74.4, 76.1, 76.9, 84.7, 78.4, 78.9, 79.5, 79.2], [2.5, 10.6, 4.4, 3.4, 2.4]],
  [3, 'EDIS', [0, 41.1, 38.3, 33.6, 36.0, 38.5, 59.4, 50.0, 47.2, 50.3, 51.4], [18.3, 11.7, 13.6, 14.4, 12.9]],
  [3, 'WebQA', [0, 68.2, 62.5, 73.2, 74.7, 75.2, 78.8, 75.3, 76.8, 79.7, 79.4], [10.6, 12.8, 3.6, 5.0, 4.2]],
  [4, 'VisualNews', [0, 12.1, 8.2, 4.8, 4.9, 6.0, 42.8, 28.6, 19.4, 21.1, 22.9], [30.7, 20.4, 14.6, 16.3, 16.9]],
  [4, 'MSCOCO', [0, 84.6, 80.8, 74.9, 76.9, 81.4, 92.3, 89.0, 88.2, 88.8, 90.1], [7.8, 8.2, 13.4, 11.9, 8.7]],
  [4, 'Fashion200K', [0, 1.2, 1.3, 2.6, 3.6, 4.0, 17.9, 13.7, 24.3, 27.6, 28.4], [16.7, 12.4, 21.7, 24.1, 24.4]],
  [5, 'NIGHTS', [24.0, 31.0, 30.8, 32.9, 31.3, 32.5, 32.0, 31.9, 33.4, 33.0, 33.7], [1.0, 1.2, 0.4, 1.6, 1.3]],
  [6, 'OVEN', [0, 36.8, 31.6, 33.2, 37.7, 39.2, 39.2, 34.7, 35.2, 38.7, 40.7], [2.4, 3.1, 2.0, 1.0, 1.5]],
  [6, 'InfoSeek', [0, 18.3, 15.4, 11.9, 17.8, 17.1, 24.0, 17.5, 16.7, 19.7, 19.2], [5.8, 2.1, 4.8, 1.9, 2.0]],
  [7, 'FashionIQ', [3.9, 22.8, 19.7, 26.1, 28.1, 29.0, 24.3, 20.5, 26.2, 28.5, 29.8], [1.5, 0.9, 0.1, 0.5, 0.9]],
  [7, 'CIRR', [6.2, 32.0, 32.7, 36.7, 45.1, 47.4, 43.9, 40.9, 43.0, 51.4, 51.1], [11.9, 8.2, 6.3, 6.3, 3.8]],
  [8, 'OVEN', [13.8, 58.7, 50.1, 51.0, 51.6, 53.1, 60.2, 55.8, 51.8, 57.8, 59.5], [1.5, 5.7, 0.8, 6.2, 6.4]],
  [8, 'InfoSeek', [11.4, 42.3, 31.5, 23.0, 25.4, 25.2, 44.6, 36.8, 25.4, 27.7, 31.1], [2.4, 5.3, 2.5, 2.3, 5.9]],
];
const average = [5.9, 36.1, 31.9, 32.0, 34.6, 36.5, 48.9, 43.3, 42.7, 45.5, 46.6];
const difference = [12.8, 11.4, 10.7, 10.9, 10.1];
const parts: Record<string, BoardPart> = {};
const delta = (name: string): BoardStat => ({ name, unit: 'score', better: 'higher',
  note: 'UniIR minus the corresponding multi-task baseline in percentage points, as published.' });
const stats: Record<string, BoardStat> = { delta: delta('Average gain') };
for (const [task, dataset] of data) {
  const name = dataset + (dataset.startsWith('Fashion') ? ' Recall@10' : ' Recall@5');
  parts['t' + task + dataset] = { name, group: tasks[task - 1] };
  stats['delta' + task + dataset] = delta('Task ' + task + ' ' + dataset + ' gain');
}

const board: Leaderboard = {
  benchmark: 'm-beir',
  static: 'paper',
  url: 'https://tiger-ai-lab.github.io/UniIR/index.html',
  feed,
  terms: 'The UniIR site publishes Table 2 under CC BY-SA 4.0. Credit the UniIR authors.',
  headline: 'Table 2 reports average recall across eight tasks and ten datasets. Fashion200K and FashionIQ use Recall@10. The remaining datasets use Recall@5.',
  parts, stats,
  async fetch() {
    await checkChart(feed, digest);
    return models.map((model, i) => {
      const metrics: Record<string, number> = {};
      if (i >= 6) metrics.delta = difference[i - 6];
      for (const [task, dataset, recall, deltas] of data) {
        metrics['t' + task + dataset] = recall[i];
        if (i >= 6) metrics['delta' + task + dataset] = deltas[i - 6];
      }
      return { model, setting: i === 0 ? 'Zero-shot' : i < 6 ? 'Without instructions' : 'With instructions',
        score: average[i], metrics };
    });
  },
};
export default board;
