import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'exec-csn',
  paper: '2404.00566',
  terms: 'Results from Table 4, Table 7 of arXiv:2404.00566. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 reports pass@1 on Exec-CSN with the authors’ GPT-3.5 test augmentation. The additional pass rates allow more attempts. Table 7 compares alternate test suites for four models. Table 9 identifies the checkpoints.',
  stats: {
    pass2: { name: 'Pass@2', unit: '%', better: 'higher' },
    pass5: { name: 'Pass@5', unit: '%', better: 'higher' },
    pass10: { name: 'Pass@10', unit: '%', better: 'higher' },
    pass1WithOriginalTests: { name: 'Pass@1 with original tests', unit: '%', better: 'higher' },
    pass1WithDS33BAugmentation: { name: 'Pass@1 with DS-33B augmentation', unit: '%', better: 'higher' },
    pass1WithDS7BAugmentation: { name: 'Pass@1 with DS-7B augmentation', unit: '%', better: 'higher' },
    pass1WithAllTestSuites: { name: 'Pass@1 with all test suites', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: '2023d5919a343c6fb976',
      rows: [2, 3, 4, 6, 7, 9, 10, 11],
      model: 2,
      score: 3,
      figureDigest: '4b15b6692be8aee1e1a5',
      names: {
        '2': 'OpenChat-3.5-0106',
        '3': 'Meta-Llama-3-8B-Instruct',
        '4': 'CodeQwen1.5-7B-Chat',
        '6': 'Magicoder-S-DS-6.7B',
        '7': 'WizardCoder-33B-V1.1',
        '9': 'CodeLlama-34B-Instruct',
        '10': 'speechless-codellama-34B-v2.0',
        '11': 'CodeLlama-70B-Instruct',
      },
      settings: {
        '2': '20 samples, temperature 0.3, top-p 0.95',
        '3': '20 samples, temperature 0.3, top-p 0.95',
        '4': '20 samples, temperature 0.3, top-p 0.95',
        '6': '20 samples, temperature 0.3, top-p 0.95',
        '7': '20 samples, temperature 0.3, top-p 0.95',
        '9': '20 samples, temperature 0.3, top-p 0.95',
        '10': '20 samples, temperature 0.3, top-p 0.95',
        '11': '20 samples, temperature 0.3, top-p 0.95',
      },
      weightRows: { '2': true, '3': true, '4': true, '6': true, '7': true, '9': true, '10': true, '11': true },
      parameterCounts: { '2': 7.0, '3': 8.0, '4': 7.0, '6': 6.7, '7': 33.0, '9': 34.0, '10': 34.0, '11': 70.0 },
      metrics: { pass2: 4, pass5: 5, pass10: 6 },
    },
    {
      anchor: 'S5.T4',
      digest: '2023d5919a343c6fb976',
      rows: [14, 8, 13],
      model: 2,
      score: 3,
      figureDigest: '4b15b6692be8aee1e1a5',
      names: { '14': 'gpt-4-0125-preview', '8': 'DeepSeek-Coder-33B-instruct', '13': 'gpt-3.5-turbo-0125' },
      settings: {
        '14': '10 samples, temperature 0.3, top-p 0.95',
        '8': '20 samples, temperature 0.3, top-p 0.95',
        '13': '10 samples, temperature 0.3, top-p 0.95',
      },
      weightRows: { '14': false, '8': true, '13': false },
      parameterCounts: { '8': 33.0 },
      metrics: { pass2: 4, pass5: 5, pass10: 6 },
      supplements: [
        {
          anchor: 'A1.T7',
          digest: '5f7b2165948be3f87fb9',
          rows: [3, 4, 5],
          model: 1,
          metrics: {
            pass1WithOriginalTests: 2,
            pass1WithDS33BAugmentation: 4,
            pass1WithDS7BAugmentation: 5,
            pass1WithAllTestSuites: 6,
          },
          transpose: true,
          labels: { 'GPT-4': 'GPT-4', 'DeepSeek-Coder-chat': 'DS-33B', 'GPT-3.5': 'GPT-3.5' },
          figureDigest: 'bae8509c7898006ed397',
        },
      ],
    },
    {
      anchor: 'S5.T4',
      digest: '2023d5919a343c6fb976',
      rows: [5],
      model: 2,
      score: 3,
      figureDigest: '4b15b6692be8aee1e1a5',
      names: { '5': 'DeepSeek-Coder-7B-instruct-v1.5' },
      settings: { '5': '20 samples, temperature 0.3, top-p 0.95' },
      weightRows: { '5': true },
      parameterCounts: { '5': 6.9 },
      metrics: { pass2: 4, pass5: 5, pass10: 6 },
      supplements: [
        {
          anchor: 'A1.T7',
          digest: '5f7b2165948be3f87fb9',
          rows: [6],
          model: 1,
          metrics: {
            pass1WithOriginalTests: 2,
            pass1WithDS33BAugmentation: 4,
            pass1WithDS7BAugmentation: 5,
            pass1WithAllTestSuites: 6,
          },
          transpose: true,
          labels: { 'DeepSeek-Coder-chat': 'DS-7B' },
          figureDigest: 'bae8509c7898006ed397',
        },
      ],
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'feedf78a3095fe77daf2f4988c558e81a561bd6681d7097ce491c47520eec9c8'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 12) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
