import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-r2-tables.ts';
import { byColumn, decimal, projectRows, projectTable } from '../lib/boards/project-results.ts';

const feed = 'https://raw.githubusercontent.com/Vchitect/ShotBench/main/README.md';
const parts = {
  SS: 'Shot size', SF: 'Shot framing', CA: 'Camera angle', LS: 'Lens size',
  LT: 'Lighting type', LC: 'Lighting conditions', SC: 'Shot composition', CM: 'Camera movement',
};

export default {
  benchmark: 'shotbench',
  static: 'paper',
  url: 'https://github.com/Vchitect/ShotBench',
  feed,
  terms: 'The ShotBench authors publish the same table in their README and on their project page (arXiv:2506.21356).',
  headline: 'Published average accuracy for questions about eight aspects of cinematography.',
  aliases: { 'Gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025' },
  parts,
  async fetch() {
    const rows = projectTable(await fetchText(feed), {
      header: [['Models', ...Object.keys(parts), 'Avg']],
      groupLabels: ['Open-Sourced VLMs', 'Proprietary VLMs', 'Ours'], width: 10, min: 26,
    });
    return projectRows(rows, (r) => ({
      model: guardSnapshot(r[0]), score: decimal(r[9]), metrics: byColumn(r, Object.keys(parts), 1),
    }));
  },
} satisfies Leaderboard;
