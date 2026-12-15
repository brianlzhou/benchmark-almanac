import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'autowebbench',
  paper: '2404.03648',
  terms: 'Results from Table 6, Table 2 of arXiv:2404.03648. The paper lists CC BY 4.0.',
  headline:
    'Table 6 reports step success on bilingual AutoWebBench. Table 2 breaks down the full model’s results by language and generalization split. Table 6 also identifies three distinct training ablations.',
  parts: {
    englishcrossTask: { name: 'Cross-task', unit: '%', better: 'higher', group: 'English' },
    englishcrossDomain: { name: 'Cross-domain', unit: '%', better: 'higher', group: 'English' },
    chinesecrossTask: { name: 'Cross-task', unit: '%', better: 'higher', group: 'Chinese' },
    chinesecrossDomain: { name: 'Cross-domain', unit: '%', better: 'higher', group: 'Chinese' },
  },
  blocks: [
    {
      anchor: 'S5.T6',
      digest: 'fc7332c5d17247907246',
      rows: [10],
      model: 0,
      score: 1,
      figureDigest: '122137c7fc2084b63f2e',
      setting: 'Supervised fine-tuning and DPO',
      parameterCounts: { '10': 6 },
      supplements: [
        {
          anchor: 'S5.T2',
          digest: 'f38c947cbeb1cbb40f7b',
          rows: [8],
          model: 0,
          metrics: { englishcrossTask: 2, englishcrossDomain: 3, chinesecrossTask: 4, chinesecrossDomain: 5 },
          figureDigest: '694475be022ad67529e2',
        },
      ],
    },
    {
      anchor: 'S5.T6',
      digest: 'fc7332c5d17247907246',
      rows: [3, 4, 5],
      model: 0,
      score: 1,
      figureDigest: '122137c7fc2084b63f2e',
      names: { '3': 'AutoWebGLM', '4': 'AutoWebGLM', '5': 'AutoWebGLM' },
      settings: { '3': 'Stage 1 data only', '4': 'Stage 2 data only', '5': 'Stages 1 and 2, supervised fine-tuning' },
      parameterCounts: { '3': 6, '4': 6, '5': 6 },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '28b63957d8012bfd5289809c343be4d0bbd4ff6ace122695fb38490a725c4708'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 4) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
