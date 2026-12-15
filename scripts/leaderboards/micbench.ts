import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'micbench',
  paper: '2402.16641',
  terms: 'Results from Table 6, Table 7 of arXiv:2402.16641. The paper lists CC BY-SA 4.0.',
  headline:
    'The authors report MICBench accuracy on 996 test questions about groups of three or four images. The ablations vary the training data and the labels used for each image.',
  parts: {
    three: { name: 'Three images', unit: '%', better: 'higher', group: 'Image count' },
    four: { name: 'Four images', unit: '%', better: 'higher', group: 'Image count' },
    yesNo: { name: 'Yes or no', unit: '%', better: 'higher', group: 'Question type' },
    which: { name: 'Which', unit: '%', better: 'higher', group: 'Question type' },
    other: { name: 'Other', unit: '%', better: 'higher', group: 'Question type' },
  },
  blocks: [
    {
      anchor: 'S6.T6',
      digest: '55147a64c12304201c7a',
      rows: [4, 12, 13],
      model: 0,
      score: 6,
      figureDigest: '1f6d34d70666cd20f5ba',
      names: { '4': 'LLaVA-v1.5-13B', '12': 'Co-Instruct', '13': 'Co-Instruct' },
      settings: {
        '4': 'Four-image context extended from 2,048 to 2,560 tokens',
        '12': 'Training variant 1, Q-Instruct-200K only',
        '13': 'Full training, ordinal image labels',
      },
      weightRows: { '4': true, '12': true, '13': true },
      metrics: { three: 4, four: 5, yesNo: 1, which: 2, other: 3 },
    },
    {
      anchor: 'S6.T6',
      digest: '55147a64c12304201c7a',
      rows: [5, 6, 10],
      model: 0,
      score: 6,
      figureDigest: '1f6d34d70666cd20f5ba',
      names: { '5': 'BakLLaVA', '6': 'mPLUG-Owl2', '10': 'GPT-4V (snapshot unspecified)' },
      settings: { '5': 'Four-image context extended from 2,048 to 2,560 tokens' },
      weightRows: { '5': true, '6': true, '10': false },
      metrics: { three: 4, four: 5 },
    },
    {
      anchor: 'S6.T8',
      digest: 'a6e179b96726e8be86d6',
      rows: [4, 5, 6, 7, 8],
      model: 0,
      score: 9,
      figureDigest: '9b50bd7701e52a0b0cc3',
      names: { '4': 'Co-Instruct', '5': 'Co-Instruct', '6': 'Co-Instruct', '7': 'Co-Instruct', '8': 'Co-Instruct' },
      settings: {
        '4': 'Training variant 2, Q-Instruct-200K, Merge2Compare',
        '5': 'Training variant 3, Q-Instruct-200K, Teach2Compare general',
        '6': 'Training variant 4, Q-Instruct-200K, Merge2Compare, Teach2Compare general',
        '7': 'Training variant 5, Q-Instruct-200K, Teach2Compare general, Teach2Compare Q&A',
        '8': 'Training variant 6, Q-Instruct-200K, Merge2Compare, Teach2Compare Q&A',
      },
      openWeights: true,
    },
    {
      anchor: 'S6.T8',
      digest: '2261d08787882d060cb4',
      rows: [1, 2, 3],
      model: 0,
      score: 5,
      figureDigest: '9b50bd7701e52a0b0cc3',
      names: { '1': 'Co-Instruct', '2': 'Co-Instruct', '3': 'Co-Instruct' },
      settings: { '1': 'Image tokens only', '2': 'Image start and end tokens', '3': 'Generic input image labels' },
      openWeights: true,
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'c53905502701e4b765328e5e9d6ad06defc3eb9ab750cdeeaf53f6cb1b9af206'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 14) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
