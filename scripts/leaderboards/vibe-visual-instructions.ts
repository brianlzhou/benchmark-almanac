import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-r1-tables.ts';
import { decimal, projectRows, projectTable } from '../lib/boards/project-results.ts';

const feed = 'https://vibe-benchmark.github.io/';
const keys = ['AD', 'RM', 'RP', 'TR', 'deicticAvg', 'PC', 'RO', 'DI', 'morphologicalAvg', 'LC', 'FS', 'BI', 'causalAvg'];
const parts = {
  deicticAvg: 'Deictic Level Avg', morphologicalAvg: 'Morphological Level Avg', causalAvg: 'Causal Level Avg',
  AD: 'Deictic · Addition', RM: 'Deictic · Removal', RP: 'Deictic · Replacement', TR: 'Deictic · Translation',
  PC: 'Morphological · Pose control', RO: 'Morphological · Reorientation', DI: 'Morphological · Draft instantiation',
  LC: 'Causal · Light control', FS: 'Causal · Flow simulation', BI: 'Causal · Billiards',
};

export default {
  benchmark: 'vibe-visual-instructions',
  url: feed,
  feed,
  terms: 'Public VIBE project leaderboard (arXiv:2602.01851).',
  headline: 'Overall score for following visual instructions across three levels. The authors omit some scores for systems without multi-image input.',
  parts,
  async fetch() {
    const rows = projectTable(await fetchText(feed), {
      header: [
        [['Model', 1, 2], ['Multi-Img', 1, 2], ['Deictic Level', 5], ['Morphological Level', 4], ['Causal Level', 4], ['Overall', 1, 2]],
        ['AD', 'RM', 'RP', 'TR', 'Avg', 'PC', 'RO', 'DI', 'Avg', 'LC', 'FS', 'BI', 'Avg'],
      ],
      width: 16, min: 17,
    });
    return projectRows(rows, (r) => {
      if (!['✓', '✗'].includes(r[1])) throw new Error('Unknown VIBE input type');
      const metrics: Record<string, number> = {};
      for (const [j, key] of keys.entries()) {
        const cell = r[j + 2];
        if (cell === '-' && r[1] === '✗' && (key === 'PC' || key === 'morphologicalAvg')) continue;
        metrics[key] = decimal(cell);
      }
      return { model: guardSnapshot(r[0]), score: decimal(r[15]), metrics };
    });
  },
} satisfies Leaderboard;
