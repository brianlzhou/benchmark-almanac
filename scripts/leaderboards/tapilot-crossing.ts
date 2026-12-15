import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'tapilot-crossing',
  paper: '2403.05307',
  terms: 'Results from Table 3 of arXiv:2403.05307. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 3 gives overall performance on Tapilot-Crossing. Agent uses tools and reasoning. Inter-Agent adds Adaptive Interaction Reflection. Each setting uses up to five prior turns.',
  parts: {
    normal: { name: 'Normal', unit: '%', better: 'higher', group: 'Interaction mode' },
    action: { name: 'Action', unit: '%', better: 'higher', group: 'Interaction mode' },
    private: { name: 'Private', unit: '%', better: 'higher', group: 'Interaction mode' },
    privateAction: { name: 'Private action', unit: '%', better: 'higher', group: 'Interaction mode' },
    code: { name: 'Code', unit: '%', better: 'higher', group: 'Result type' },
    choice: { name: 'Choice', unit: '%', better: 'higher', group: 'Result type' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '08cd8f4b6a0f19aa5e52',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 8,
      figureDigest: 'f3590922c52232e8582a',
      names: {
        '2': 'codellama-34b-instruct-hf',
        '3': 'codellama-34b-instruct-hf',
        '4': 'codellama-34b-instruct-hf',
        '5': 'Claude-2.1',
        '6': 'Claude-2.1',
        '7': 'Claude-2.1',
        '8': 'gpt-4-1106-preview',
        '9': 'gpt-4-1106-preview',
        '10': 'gpt-4-1106-preview',
        '11': 'GPT-4-32k (snapshot unspecified)',
        '12': 'GPT-4-32k (snapshot unspecified)',
        '13': 'GPT-4-32k (snapshot unspecified)',
      },
      setting: 1,
      parameterCounts: { '2': 34, '3': 34, '4': 34 },
      metrics: { normal: 2, action: 3, private: 4, privateAction: 5, code: 6, choice: 7 },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'bf9a8c9299e6eb556184b7b1918c798ffb3c7c26ebe5477e6d5a7ea2d9e7e21a'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 12) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
