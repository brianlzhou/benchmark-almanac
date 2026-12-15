// The official Arena ranks by anonymous voting and also reports an all-votes Elo.
// Each GPT-4o pipeline is a joint entry with an image generator.
import type { Leaderboard } from './types.ts';
import { parseCsv, fetchText } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/ali-vilab/IDEA-Bench-Arena';
const feed = url + '/raw/main/arena_elo/results/latest/leaderboard.csv';
const board: Leaderboard = {
  benchmark: 'idea-bench', url, feed,
  terms: 'The official IDEA-Bench Arena publishes the current ratings in a CC BY 4.0 Hugging Face Space.',
  headline: 'Elo from anonymous votes in the official IDEA-Bench Arena. Each entry names the complete design system.',
  stats: { full: { name: 'Elo including open votes', unit: 'elo', better: 'higher' } },
  async fetch() {
    const rows = parseCsv(await fetchText(feed)).map((r) => {
      const model = r.Model.trim();
      const anon = r['Arena Elo rating (anony)'];
      const full = r['Arena Elo rating (full)'];
      if (model !== r.key.trim() || ![anon, full].every((s) => s?.trim() && Number.isFinite(+s))) {
        throw new Error('IDEA-Bench: missing Elo for ' + model);
      }
      const names = model.split(' + ').map((name) => name === 'GPT-4o' ? name + ' (snapshot unspecified)' : name);
      return {
        model, models: names.length > 1 ? names : undefined, score: Number(anon), metrics: { full: Number(full) },
        link: r.link, license: r.license, submitter: r.creator,
      };
    });
    return verifyRows(rows, 7, 'IDEA-Bench');
  },
};
export default board;
