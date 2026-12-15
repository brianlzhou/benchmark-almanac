// The Space reads data/eval_board.csv. The Gradio runtime can be offline
// while the public table is still available at the repository URL.
import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/3B-Group/ConvRe-Leaderboard';
const feed = url + '/raw/main/data/eval_board.csv';
const keys = ['Re2Text-Easy', 'Text2Re-Easy', 'Re2Text-Hard', 'Text2Re-Hard'];
const board: Leaderboard = {
  benchmark: 'convre', url, feed,
  terms: 'The authors publish the leaderboard CSV in the MIT-licensed ConvRe Space.',
  headline: 'Mean accuracy across the two conversion directions and two difficulty levels, as reported by ConvRe.',
  parts: {
    'Re2Text-Easy': { name: 'Relation to text', group: 'Easy' },
    'Text2Re-Easy': { name: 'Text to relation', group: 'Easy' },
    'Re2Text-Hard': { name: 'Relation to text', group: 'Hard' },
    'Text2Re-Hard': { name: 'Text to relation', group: 'Hard' },
  },
  async fetch() {
    const rows = parseCsv(await fetchText(feed)).map(r => {
      const read = (k: string) => {
        const v = r[k]?.trim();
        if (!v || !(+v >= 0 && +v <= 100)) throw new Error('ConvRe: invalid ' + k);
        return +v;
      };
      const metrics = Object.fromEntries(keys.map(k => [k, read(k)]));
      const score = read('Avg');
      const size = r['Model Size'].match(/^(\d+(?:\.\d+)?)([MB])$/);
      if (Math.abs(score - Object.values(metrics).reduce((a, b) => a + b, 0) / 4) > 0.101) throw new Error('ConvRe: changed mean');
      const params = size ? +size[1] / (size[2] === 'M' ? 1000 : 1) : undefined;
      return { model: r.Models.trim(), score, params, metrics };
    });
    return verifyRows(rows, 10, 'ConvRe');
  },
};
export default board;
