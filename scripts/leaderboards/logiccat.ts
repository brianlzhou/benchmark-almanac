import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'logiccat',
  paper: '2505.18744',
  terms:
    'Results from Table 4, Table 5 of arXiv:2505.18744. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 reports execution accuracy (EX) and valid efficiency score (VES) by difficulty and reasoning type. Table 5 repeats the execution test without chain-of-thought prompting.',
  harnesses: 'system',
  parts: {
    easyEX: { name: 'Easy EX' },
    easyVES: { name: 'Easy VES' },
    mediumEX: { name: 'Medium EX' },
    mediumVES: { name: 'Medium VES' },
    hardEX: { name: 'Hard EX' },
    hardVES: { name: 'Hard VES' },
    physicalEX: { name: 'Physical EX' },
    physicalVES: { name: 'Physical VES' },
    mathematicalEX: { name: 'Mathematical EX' },
    mathematicalVES: { name: 'Mathematical VES' },
    commonsenseEX: { name: 'Commonsense EX' },
    commonsenseVES: { name: 'Commonsense VES' },
    hypotheticalEX: { name: 'Hypothetical EX' },
    hypotheticalVES: { name: 'Hypothetical VES' },
  },
  stats: {
    ves: { name: 'Overall VES', unit: '%', better: 'higher' },
    cotDifference: {
      name: 'Change with chain of thought (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Table 5 pairs the two prompting settings. The change is listed with the without-CoT result.',
    },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: '928959c9762fbc97a190',
      rows: [3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 23, 24, 25, 26, 27, 28, 29, 30],
      model: 0,
      score: 15,
      figureDigest: '9936d4677e860a50c1b9',
      names: {
        '3': 'Gemini-2.5-Pro',
        '4': 'o4-mini',
        '5': 'o3-mini',
        '6': 'GPT-4.1',
        '7': 'GPT-4o',
        '8': 'Claude-4.0-Sonnet',
        '9': 'Claude-3.7-Sonnet',
        '11': 'Qwen3-235B-A22B',
        '12': 'Qwen2.5-72B-Instruct',
        '13': 'Deepseek-R1',
        '14': 'Deepseek-V3',
        '15': 'Kimi-Dev-72B',
        '16': 'MiniMax-M1-80K',
        '18': 'Qwen3-Coder-480B',
        '19': 'Qwen2.5-Coder-34B (paper label)',
        '20': 'Seed-Coder-8B',
        '21': 'Deepseek-Coder-V2',
        '23': 'XiYanSQL',
        '24': 'OmniSQL-32B',
        '25': 'SQLCoder-70B',
        '26': 'GPT-4o',
        '27': 'Gemini 2.5 (variant unspecified)',
        '28': 'GPT-4o',
        '29': 'GPT-4o',
        '30': 'GPT-4o',
      },
      setting: 'Chain of thought',
      harnessNames: { '26': 'CHASE-SQL', '27': 'CHASE-SQL', '28': 'Chess-SQL', '29': 'DIN-SQL', '30': 'DAIL-SQL' },
      metrics: {
        easyEX: 1,
        easyVES: 2,
        mediumEX: 3,
        mediumVES: 4,
        hardEX: 5,
        hardVES: 6,
        physicalEX: 7,
        physicalVES: 8,
        mathematicalEX: 9,
        mathematicalVES: 10,
        commonsenseEX: 11,
        commonsenseVES: 12,
        hypotheticalEX: 13,
        hypotheticalVES: 14,
        ves: 16,
      },
      parameterCounts: { '11': 235, '12': 72, '15': 72, '18': 480, '19': 34, '20': 8, '24': 32, '25': 70 },
      weightRows: {
        '3': false,
        '4': false,
        '5': false,
        '6': false,
        '7': false,
        '8': false,
        '9': false,
        '11': true,
        '12': true,
        '13': true,
        '14': true,
        '15': true,
        '16': true,
        '18': true,
        '19': true,
        '20': true,
        '21': true,
      },
    },
    {
      anchor: 'S5.T5',
      digest: 'a3b5cf95711adc4b681b',
      rows: [3, 4, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17],
      model: 0,
      score: 1,
      figureDigest: '3e1860f61dc8139d80ff',
      names: {
        '3': 'Deepseek-R1',
        '4': 'Gemini-2.5-Pro',
        '6': 'GPT-4.1',
        '7': 'Qwen3-235B-A22B',
        '8': 'Qwen3-Coder-480B',
        '9': 'Claude-3.7-Sonnet',
        '11': 'GPT-4o',
        '12': 'Gemini 2.5 (variant unspecified)',
        '13': 'GPT-4o',
        '14': 'GPT-4o',
        '15': 'GPT-4o',
        '16': 'XiYanSQL',
        '17': 'OmniSQL-32B',
      },
      setting: 'Without chain of thought',
      harnessNames: { '11': 'CHASE-SQL', '12': 'CHASE-SQL', '13': 'Chess-SQL', '14': 'DIN-SQL', '15': 'DAIL-SQL' },
      parameterCounts: { '7': 235 },
    },
  ],
};
const paper = publishedArxiv(config);

export default {
  ...paper,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(paper.feed);
    const rows = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    function grid(anchor: string, digest: string, figureDigest: string) {
      const found = tables.filter((t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest);
      if (found.length !== 1) throw new Error('Review table ' + anchor);
      return found[0].rows;
    }

    const paired = grid('S5.T5', 'a3b5cf95711adc4b681b', '3e1860f61dc8139d80ff');
    const b = config.blocks[1];
    const ids = new Set<LeaderboardRow>();
    for (const i of b.rows) {
      const result = rows.filter(
        (r) => r.setting === b.setting && r.model === b.names?.[i] && r.harness === b.harnessNames?.[i],
      );
      const row = result[0];
      const value = paired[i][3].match(/^([↑↓])\s*(\d+\.\d+)$/);
      if (!value || result.length !== 1 || ids.has(row) || Number(paired[i][1]) !== row.score)
        throw new Error('Review Table 5 paired result');
      ids.add(row);
      (row.metrics ??= {}).cotDifference = (value[1] === '↓' ? -1 : 1) * Number(value[2]);
    }

    return rows;
  },
} satisfies Leaderboard;
