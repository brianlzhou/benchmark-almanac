import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-r2-tables.ts';
import { byColumn, decimal, projectRows, projectTable } from '../lib/boards/project-results.ts';

const feed = 'https://mmworld-bench.github.io/';
const parts = {
  artSports: 'Art & Sports', business: 'Business', science: 'Science', health: 'Health & Medicine',
  embodied: 'Embodied Tasks', engineering: 'Tech & Engineering', game: 'Game',
};

export default {
  benchmark: 'mmworld',
  url: feed + '#leaderboard',
  feed,
  terms: 'Public MMWorld leaderboard on the authors’ project page, described in arXiv:2406.08407.',
  headline: 'The authors report the average accuracy over the human-annotated MMWorld data and separate accuracies for seven disciplines.',
  parts,
  async fetch() {
    const rows = projectTable(await fetchText(feed), {
      header: [['Model', ...Object.values(parts), 'Average']], width: 9, min: 15,
    });
    return projectRows(rows, (r) => ({
      model: guardSnapshot(r[0]), score: decimal(r[8]), metrics: byColumn(r, Object.keys(parts), 1),
    }));
  },
} satisfies Leaderboard;
