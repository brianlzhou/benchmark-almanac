import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

const paper = publishedArxiv({
  benchmark: 'nevis-22',
  paper: '2211.11747',
  terms: 'Results from Table 5 of arXiv:2211.11747. The paper lists CC BY 4.0.',
  headline:
    'Table 5 reports FT-d average error on all 27 meta-test tasks. Only the meta-training stream varies. The three random variants use five seeds. The default row conflicts with the text and is omitted.',
  stats: {
    tasks: { name: 'Meta-training tasks', unit: 'count' },
    sd: { name: 'Test error standard deviation (percentage points)', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S5.T5',
      digest: 'c3aebf960132c7aa8e53',
      rows: [2, 3, 5, 7, 8],
      model: 0,
      score: [2, 100],
      names: {
        '2': 'NEVIS FT-d (ResNet34)',
        '3': 'NEVIS FT-d (ResNet34)',
        '5': 'NEVIS FT-d (ResNet34)',
        '7': 'NEVIS FT-d (ResNet34)',
        '8': 'NEVIS FT-d (ResNet34)',
      },
      setting: 0,
      metrics: { tasks: 1 },
    },
    {
      anchor: 'S5.T5',
      digest: 'c3aebf960132c7aa8e53',
      rows: [4, 6, 9],
      model: 0,
      score: [2, 100],
      names: { '4': 'NEVIS FT-d (ResNet34)', '6': 'NEVIS FT-d (ResNet34)', '9': 'NEVIS FT-d (ResNet34)' },
      setting: 0,
      trialCount: 5,
      metrics: { tasks: 1, sd: [2, 100, 'std'] },
    },
  ],
});

export default {
  ...paper,
  async fetch() {
    const rows = await paper.fetch();
    for (const row of rows) {
      row.score = tenths(row.score);
      if (row.metrics?.sd !== undefined) row.metrics.sd = tenths(row.metrics.sd);
    }
    return rows;
  },
};

// The source fractions have at most three decimal places. Restore their
// display precision after multiplying by 100 and reject any extra digits.
function tenths(value: number): number {
  const result = Number(value.toFixed(1));
  if (!Number.isFinite(value) || Math.abs(result - value) > 1e-11) throw Error('Unexpected percentage precision');
  return result;
}
