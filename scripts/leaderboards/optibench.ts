import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';

const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'optibench',
  paper: '2407.09887',
  terms: 'Results from Table 2 and Table 11 of arXiv:2407.09887. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 2 reports end-to-end accuracy over all OptiBench problems, where the model must formulate the program and call a solver for the optimum.',
  parts: {
    linearNoTable: { name: 'Linear without a table', unit: '%', better: 'higher', group: 'Problem type' },
    linearTable: { name: 'Linear with a table', unit: '%', better: 'higher', group: 'Problem type' },
    nonlinearNoTable: { name: 'Nonlinear without a table', unit: '%', better: 'higher', group: 'Problem type' },
    nonlinearTable: { name: 'Nonlinear with a table', unit: '%', better: 'higher', group: 'Problem type' },
  },
  stats: {
    llmRuntime: { name: 'Generated code runtime', unit: 'seconds', better: 'lower',
      note: 'Table 11 compares only samples this model and prompt solved correctly.' },
    humanRuntime: { name: 'Human code runtime', unit: 'seconds', better: 'lower',
      note: 'The human comparison uses the same correctly solved subset as the generated code.' },
    codePass: { name: 'Generated code that runs', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: 'c7bd5f4807d93401676b',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 20, 21],
      model: 0,
      score: 5,
      figureDigest: 'b0f2eea27dfbb77c55ef',
      settings: {
        '3': 'Zero-shot prompt',
        '4': 'Zero-shot prompt',
        '5': 'Zero-shot prompt',
        '6': 'Zero-shot prompt',
        '7': 'Zero-shot prompt',
        '8': 'Zero-shot prompt',
        '9': 'Zero-shot prompt',
        '10': 'Zero-shot prompt',
        '11': 'Zero-shot prompt',
        '12': 'Zero-shot prompt',
        '14': 'Few-shot prompt',
        '15': 'Few-shot prompt',
        '16': 'Few-shot prompt',
        '17': 'Few-shot prompt',
        '18': 'Few-shot prompt',
        '20': 'Supervised fine-tuning on synthetic data',
        '21': 'Supervised fine-tuning on synthetic data',
      },
      metrics: { linearNoTable: 1, linearTable: 2, nonlinearNoTable: 3, nonlinearTable: 4, codePass: 6 },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (createHash('sha256').update(html).digest('hex') !== '359e88d9ed1245ed9f6e2753abe6eb0bd91d0bd44c3c9e74061b17c39885a863') {
      throw Error('Review the paper and its supplemental results');
    }
    const rows = publishedRows(html, source.blocks);
    // Table 11 in seconds. Table 2 does not have a few-shot Mistral row.
    // Its zero-shot GPT-40-mini label also differs from gpt-4o-mini.
    const additions: [number, string, string, number, number[]][] = [
      [2, 'Mistral-7B-Instruct-v0.3', 'Zero-shot prompt', 0.3, [0.16, 0.154]],
      [3, 'Qwen2-7b-Instruct', 'Zero-shot prompt', 2.6, [0.403, 0.157]],
      [11, 'Qwen2-7b-Instruct', 'Few-shot prompt', 46, [0.212, 0.143]],
      [5, 'DeepSeek-V2.5 (snapshot unspecified)', 'Zero-shot prompt', 62.5, [0.259, 0.157]],
      [12, 'DeepSeek-V2.5 (snapshot unspecified)', 'Few-shot prompt', 67.3, [0.146, 0.135]],
      [13, 'GPT-4o-mini (snapshot unspecified)', 'Few-shot prompt', 55, [0.114, 0.145]],
      [9, 'GPT-4o (snapshot unspecified)', 'Zero-shot prompt', 66.1, [0.199, 0.157]],
      [14, 'GPT-4o (snapshot unspecified)', 'Few-shot prompt', 69.4, [0.152, 0.158]],
    ];
    for (const [idx, model, setting, score, values] of additions) {
      const row = rows[idx];
      if (!row || row.model !== model || (row.setting ?? '') !== setting || row.score !== score) {
        throw Error('Review the model and configuration of the supplemental row');
      }
      const keys = ['llmRuntime', 'humanRuntime'];
      if (keys.length !== values.length || keys.some(k => row.metrics?.[k] !== undefined)) {
        throw Error('Conflicting supplemental fields');
      }
      row.metrics = { ...row.metrics, ...Object.fromEntries(keys.map((k, i) => [k, values[i]])) };
    }
    return rows;
  },
};
export default board;
