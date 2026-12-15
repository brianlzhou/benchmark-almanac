import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

const paper = publishedArxiv({
  benchmark: 'ambigraph-eval',
  paper: '2508.09631',
  terms: 'Results from Table 2 of arXiv:2508.09631. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports Ambiguity-Resolved Execution Accuracy. Each generated query must return a single valid answer, and the results together must cover the target set.',
  aliases: { 'Qwen-2.5-Instruct-72B': 'qwen2-5-72b', 'LLaMA-3.1-Instruct-8B': 'llama-3-1-8b' },
  parts: {
    a1: { name: 'Same entity', unit: '%', better: 'higher', group: 'Attribute' },
    a2: { name: 'Cross-entity', unit: '%', better: 'higher', group: 'Attribute' },
    a3: { name: 'Average', unit: '%', better: 'higher', group: 'Attribute' },
    r1: { name: 'Same entity', unit: '%', better: 'higher', group: 'Relationship' },
    r2: { name: 'Cross-entity', unit: '%', better: 'higher', group: 'Relationship' },
    r3: { name: 'Average', unit: '%', better: 'higher', group: 'Relationship' },
    b1: { name: 'Same entity', unit: '%', better: 'higher', group: 'Attribute and relationship' },
    b2: { name: 'Cross-entity', unit: '%', better: 'higher', group: 'Attribute and relationship' },
    b3: { name: 'Average', unit: '%', better: 'higher', group: 'Attribute and relationship' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '73f7120bf7377c52cfdc',
      rows: [2, 3, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 13,
      figureDigest: '263f4afe9762f5a1e8dd',
      parameterCounts: { '3': 405, '6': 72, '9': 8, '10': 7 },
      weightRows: { '2': false, '3': true, '5': false, '6': true, '7': false, '8': true, '9': true, '10': true },
      metrics: { a1: 1, a2: 2, a3: 3, r1: 5, r2: 6, r3: 7, b1: 9, b2: 10, b3: 11 },
    },
    {
      anchor: 'S3.T2',
      digest: '73f7120bf7377c52cfdc',
      rows: [4],
      model: 0,
      score: 13,
      figureDigest: '263f4afe9762f5a1e8dd',
      openWeights: false,
      metrics: { a1: 1, a2: 2, a3: 3, r1: 5, r2: 6, r3: 7, b1: 9, b3: 11 },
    },
  ],
});

// A style span splits the digits in S3.T2.4.1.5.11. The table digest above guards this cell too.
export default {
  ...paper,
  async fetch() {
    const rows = await paper.fetch();
    const matches = rows.filter((row) => row.model === 'O1-mini');
    const row = matches[0];
    if (matches.length !== 1 || !row?.metrics || row.score !== 73.39 || 'b2' in row.metrics) {
      throw new Error('Review the split number in S3.T2.4.1.5.11');
    }
    row.metrics.b2 = 68.48;
    return rows;
  },
};
