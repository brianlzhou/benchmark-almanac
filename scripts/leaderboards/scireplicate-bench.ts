import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';

const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'scireplicate-bench',
  paper: '2504.00255v2',
  terms: 'Results from Table 3, Table 4 and Table A2 of arXiv:2504.00255. The paper lists CC BY 4.0.',
  headline:
    'Table 3 gives execution accuracy on 100 reproduction tasks. Each model runs alone and with three agent systems. Table 4 adds prompt information about missing or inconsistent implementation details. CodeBLEU remains on a zero-to-one scale.',
  harnesses: 'system',
  stats: {
    subsetHumanMean: { name: 'Human graph accuracy, 20 tasks', unit: 'score', better: 'higher',
      note: 'Table A2 gives the three annotators’ mean on a zero-to-one scale.' },
    subsetHumanDeviation: { name: 'Human graph accuracy standard deviation, 20 tasks', unit: 'score',
      note: 'Table A2 gives the spread of the human ratings on the same zero-to-one scale.' },
    subsetJudgeMean: { name: 'GPT-4o graph accuracy, 20 tasks', unit: 'score', better: 'higher',
      note: 'Table A2 reports the automated rating on the same subset on a zero-to-one scale.' },

    codeBLEU: { name: 'CodeBLEU', unit: 'score', better: 'higher' },
    reasoningGraphAccuracy: { name: 'Reasoning graph accuracy', unit: '%', better: 'higher' },
    intraFileRecall: { name: 'Intra-file recall', unit: '%', better: 'higher' },
    crossFileRecall: { name: 'Cross-file recall', unit: '%', better: 'higher' },
    aPIRecall: { name: 'API recall', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: 'a420bcb9137b6e75309c',
      rows: [3, 4, 5, 6],
      model: 0,
      score: [1, 100],
      figureDigest: '7e7b6b646dd7eb0d4fcb',
      names: { '3': 'GPT-4o-mini', '4': 'GPT-4o-mini', '5': 'GPT-4o-mini', '6': 'GPT-4o-mini' },
      harnessNames: { '4': 'Paper Agent', '5': 'Code Agent', '6': 'Sci-Reproducer' },
      metrics: {
        codeBLEU: 2,
        reasoningGraphAccuracy: [3, 100],
        intraFileRecall: [4, 100],
        crossFileRecall: [5, 100],
        aPIRecall: [6, 100],
      },
    },
    {
      anchor: 'S5.T3',
      digest: 'a420bcb9137b6e75309c',
      rows: [8, 9, 10, 11],
      model: 0,
      score: [1, 100],
      figureDigest: '7e7b6b646dd7eb0d4fcb',
      names: { '8': 'GPT-4o', '9': 'GPT-4o', '10': 'GPT-4o', '11': 'GPT-4o' },
      harnessNames: { '9': 'Paper Agent', '10': 'Code Agent', '11': 'Sci-Reproducer' },
      metrics: {
        codeBLEU: 2,
        reasoningGraphAccuracy: [3, 100],
        intraFileRecall: [4, 100],
        crossFileRecall: [5, 100],
        aPIRecall: [6, 100],
      },
    },
    {
      anchor: 'S5.T3',
      digest: 'a420bcb9137b6e75309c',
      rows: [13, 14, 15, 16],
      model: 0,
      score: [1, 100],
      figureDigest: '7e7b6b646dd7eb0d4fcb',
      names: { '13': 'Claude-Sonnet-3.7', '14': 'Claude-Sonnet-3.7', '15': 'Claude-Sonnet-3.7', '16': 'Claude-Sonnet-3.7' },
      harnessNames: { '14': 'Paper Agent', '15': 'Code Agent', '16': 'Sci-Reproducer' },
      metrics: {
        codeBLEU: 2,
        reasoningGraphAccuracy: [3, 100],
        intraFileRecall: [4, 100],
        crossFileRecall: [5, 100],
        aPIRecall: [6, 100],
      },
    },
    {
      anchor: 'S5.T3',
      digest: 'a420bcb9137b6e75309c',
      rows: [18, 19, 20, 21],
      model: 0,
      score: [1, 100],
      figureDigest: '7e7b6b646dd7eb0d4fcb',
      names: { '18': 'Gemini-2.0-Flash', '19': 'Gemini-2.0-Flash', '20': 'Gemini-2.0-Flash', '21': 'Gemini-2.0-Flash' },
      harnessNames: { '19': 'Paper Agent', '20': 'Code Agent', '21': 'Sci-Reproducer' },
      metrics: {
        codeBLEU: 2,
        reasoningGraphAccuracy: [3, 100],
        intraFileRecall: [4, 100],
        crossFileRecall: [5, 100],
        aPIRecall: [6, 100],
      },
    },
    {
      anchor: 'S5.T3',
      digest: 'a420bcb9137b6e75309c',
      rows: [23, 24, 25, 26],
      model: 0,
      score: [1, 100],
      figureDigest: '7e7b6b646dd7eb0d4fcb',
      names: { '23': 'Deepseek-V3', '24': 'Deepseek-V3', '25': 'Deepseek-V3', '26': 'Deepseek-V3' },
      harnessNames: { '24': 'Paper Agent', '25': 'Code Agent', '26': 'Sci-Reproducer' },
      metrics: {
        codeBLEU: 2,
        reasoningGraphAccuracy: [3, 100],
        intraFileRecall: [4, 100],
        crossFileRecall: [5, 100],
        aPIRecall: [6, 100],
      },
    },
    {
      anchor: 'S5.T3',
      digest: 'a420bcb9137b6e75309c',
      rows: [28, 29, 30, 31],
      model: 0,
      score: [1, 100],
      figureDigest: '7e7b6b646dd7eb0d4fcb',
      names: { '28': 'o3-mini', '29': 'o3-mini', '30': 'o3-mini', '31': 'o3-mini' },
      setting: 'Low reasoning effort',
      harnessNames: { '29': 'Paper Agent', '30': 'Code Agent', '31': 'Sci-Reproducer' },
      metrics: {
        codeBLEU: 2,
        reasoningGraphAccuracy: [3, 100],
        intraFileRecall: [4, 100],
        crossFileRecall: [5, 100],
        aPIRecall: [6, 100],
      },
    },
    {
      anchor: 'S5.T3',
      digest: 'a420bcb9137b6e75309c',
      rows: [33, 34, 35, 36],
      model: 0,
      score: [1, 100],
      figureDigest: '7e7b6b646dd7eb0d4fcb',
      names: { '33': 'o3-mini', '34': 'o3-mini', '35': 'o3-mini', '36': 'o3-mini' },
      setting: 'Medium reasoning effort',
      harnessNames: { '34': 'Paper Agent', '35': 'Code Agent', '36': 'Sci-Reproducer' },
      metrics: {
        codeBLEU: 2,
        reasoningGraphAccuracy: [3, 100],
        intraFileRecall: [4, 100],
        crossFileRecall: [5, 100],
        aPIRecall: [6, 100],
      },
    },
    {
      anchor: 'S5.T3',
      digest: 'a420bcb9137b6e75309c',
      rows: [38, 39, 40, 41],
      model: 0,
      score: [1, 100],
      figureDigest: '7e7b6b646dd7eb0d4fcb',
      names: { '38': 'o3-mini', '39': 'o3-mini', '40': 'o3-mini', '41': 'o3-mini' },
      setting: 'High reasoning effort',
      harnessNames: { '39': 'Paper Agent', '40': 'Code Agent', '41': 'Sci-Reproducer' },
      metrics: {
        codeBLEU: 2,
        reasoningGraphAccuracy: [3, 100],
        intraFileRecall: [4, 100],
        crossFileRecall: [5, 100],
        aPIRecall: [6, 100],
      },
    },
    {
      anchor: 'S5.T4',
      digest: '168e1778313005690486',
      rows: [2, 3, 4],
      model: 0,
      score: [1, 100],
      figureDigest: '708b74fbddda07c36ec1',
      names: { '4': 'o3-mini' },
      settings: {
        '2': 'Additional information',
        '3': 'Additional information',
        '4': 'Additional information · Low reasoning effort',
      },
      harnessNames: { '2': 'Sci-Reproducer', '3': 'Sci-Reproducer', '4': 'Sci-Reproducer' },
      metrics: {
        codeBLEU: 2,
        reasoningGraphAccuracy: [3, 100],
        intraFileRecall: [4, 100],
        crossFileRecall: [5, 100],
        aPIRecall: [6, 100],
      },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (createHash('sha256').update(html).digest('hex') !== 'd258534915bcfc47c84e419ac65ade40db8a83beac0c26ab01022e9d6397518f') {
      throw Error('Review the paper and its supplemental results');
    }
    const rows = publishedRows(html, source.blocks);
    // Appendix Table A2 rechecks a 20-task subset under the Sci-Reproducer
    // harness, separate from the full table and its 100-task percentage.
    const additions: [number, string, string, number, number[]][] = [
      [3, 'GPT-4o-mini', '', 17, [0.768, 0.066, 0.782]],
      [27, 'o3-mini', 'Medium reasoning effort', 24, [0.789, 0.033, 0.79]],
    ];
    for (const [idx, model, setting, score, values] of additions) {
      const row = rows[idx];
      if (!row || row.model !== model || (row.setting ?? '') !== setting || row.score !== score || row.harness !== 'Sci-Reproducer') {
        throw Error('Review the model and configuration of the supplemental row');
      }
      const keys = ['subsetHumanMean', 'subsetHumanDeviation', 'subsetJudgeMean'];
      if (keys.length !== values.length || keys.some(k => row.metrics?.[k] !== undefined)) {
        throw Error('Conflicting supplemental fields');
      }
      row.metrics = { ...row.metrics, ...Object.fromEntries(keys.map((k, i) => [k, values[i]])) };
    }
    return rows;
  },
};
export default board;
