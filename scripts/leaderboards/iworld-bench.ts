import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/EmbodiedCity/iWorld-Bench';
const feed = url + '/raw/main/data/results.csv';
const fields = {
  quality: 'Image Quality', brightness: 'Brightness Consistency', temperature: 'Color Temperature',
  sharpness: 'Sharpness Retention', motion: 'Motion Smoothness', trajectory: 'Trajectory Accuracy',
  memory: 'Memory Symmetry', alignment: 'Trajectory Alignment',
};
const board: Leaderboard = {
  benchmark: 'iworld-bench', url, feed,
  terms: 'EmbodiedCity publishes the iWorld-Bench leaderboard in a public Hugging Face Space with no robots.txt restriction on the CSV.',
  headline: 'The reported average across all eight metrics, converted from a 0 to 1 scale to a percentage.',
  stats: Object.fromEntries(Object.entries(fields).map(([k, name]) => [k, { name, unit: '%', better: 'higher' }])),
  async fetch() {
    const rows = parseCsv(await fetchText(feed)).map((r) => {
      const read = (name: string) => {
        const value = r[name]?.trim();
        if (!value || !(+value >= 0 && +value <= 1)) throw new Error('iWorld-Bench: invalid ' + name);
        return Number(value) * 100;
      };
      const metrics = Object.fromEntries(Object.entries(fields).map(([key, name]) => [key, read(name)]));
      return { model: r.Model.trim(), setting: r.Category, score: read('Average'), metrics };
    });
    return verifyRows(rows, 14, 'iWorld-Bench');
  },
};
export default board;
