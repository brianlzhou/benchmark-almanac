import type { LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'ablationbench',
  paper: '2507.08038',
  terms: 'Results from Table 3, Table 7, Table 8, Table 11, Table 12 of arXiv:2507.08038. The paper lists CC BY 4.0.',
  headline:
    'Table 3 gives macro F1@k averaged across AuthorAblation at k = 5 and ReviewerAblation at k = 2. The LM planner uses one prompt. The agent planner uses SWE-agent. F1, recall and precision appear as percentages. nDCG stays on a 0–1 scale.',
  harnesses: 'system',
  parts: {
    author: { name: 'AuthorAblation F1@5', unit: '%', better: 'higher', group: 'Task' },
    reviewer: { name: 'ReviewerAblation F1@2', unit: '%', better: 'higher', group: 'Task' },
  },
  stats: {
    precision: { name: 'Precision@k', unit: '%', better: 'higher' },
    recall: { name: 'Recall@k', unit: '%', better: 'higher' },
    ap: { name: 'Author precision@5', unit: '%', better: 'higher' },
    ar: { name: 'Author recall@5', unit: '%', better: 'higher' },
    ndcg: { name: 'Author nDCG@5', unit: 'score', better: 'higher' },
    rp: { name: 'Reviewer precision@2', unit: '%', better: 'higher' },
    rr: { name: 'Reviewer recall@2', unit: '%', better: 'higher' },
    year2324: { name: 'Reviewer recall@2 · 2023–2024', unit: '%', better: 'higher' },
    year25: { name: 'Reviewer recall@2 · 2025', unit: '%', better: 'higher' },
    accepted: { name: 'Reviewer recall@2 · accepted papers', unit: '%', better: 'higher' },
    rejected: { name: 'Reviewer recall@2 · rejected papers', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S7.T3',
      digest: '1491539787914694b238',
      rows: [2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: [3, 100],
      figureDigest: '1d58f5fedc4e3f616dcf',
      setting: 'LM-Planner',
      parameterCounts: { '5': 405, '6': 120, '8': 122 },
      metrics: { precision: [1, 100], recall: [2, 100] },
      supplements: [
        {
          anchor: 'A3.T7',
          digest: '7ec4bb1d24d5ff05bbcb',
          rows: [2, 3, 4, 5, 6, 7, 8],
          model: 0,
          metrics: { author: [3, 100], ap: [1, 100], ar: [2, 100], ndcg: 4 },
          labels: {
            'GPT-5.4': 'w/ GPT-5.4',
            'o3-mini': 'w/ o3-mini',
            'Gemini 2.5 Flash': 'w/ Gemini 2.5 Flash',
            'Llama 3.1 405B Instruct': 'w/ Llama 3.1 405B Instruct',
            'GPT-OSS-120B': 'w/ GPT-OSS-120B',
            'MiniMax-M2.5': 'w/ MiniMax-M2.5',
            'Qwen3.5-122B-A10B': 'w/ Qwen3.5-122B-A10B',
          },
          figureDigest: 'af2cdc8b95d25d2189fa',
        },
        {
          anchor: 'A3.T8',
          digest: 'b3c46ac03cd589449c74',
          rows: [2, 3, 4, 5, 6, 7, 8],
          model: 0,
          metrics: { reviewer: [3, 100], rp: [1, 100], rr: [2, 100] },
          labels: {
            'GPT-5.4': 'w/ GPT-5.4',
            'o3-mini': 'w/ o3-mini',
            'Gemini 2.5 Flash': 'w/ Gemini 2.5 Flash',
            'Llama 3.1 405B Instruct': 'w/ Llama 3.1 405B Instruct',
            'GPT-OSS-120B': 'w/ GPT-OSS-120B',
            'MiniMax-M2.5': 'w/ MiniMax-M2.5',
            'Qwen3.5-122B-A10B': 'w/ Qwen3.5-122B-A10B',
          },
          figureDigest: '017feda8a282b0623819',
        },
        {
          anchor: 'A3.SS2.tab1',
          digest: '55104cee36ae5a7a3d31',
          rows: [2, 4, 5, 3, 6, 7, 8],
          model: 0,
          metrics: { year2324: [1, 100], year25: [2, 100] },
          labels: {
            'GPT-5.4': 'w/ GPT-5.4',
            'o3-mini': 'w/ o3-mini',
            'Gemini 2.5 Flash': 'w/ Gemini 2.5 Flash',
            'Llama 3.1 405B Instruct': 'w/ Llama 3.1 405B Instruct',
            'GPT-OSS-120B': 'w/ GPT OSS 120B',
            'MiniMax-M2.5': 'w/ MiniMax M2.5',
            'Qwen3.5-122B-A10B': 'w/ Qwen 3.5 122B',
          },
          figureDigest: '9835813866eb9bb2636e',
        },
      ],
    },
    {
      anchor: 'S7.T3',
      digest: '1491539787914694b238',
      rows: [10, 11, 12, 13, 14],
      model: 0,
      score: [3, 100],
      figureDigest: '1d58f5fedc4e3f616dcf',
      setting: 'Agent-Planner',
      harness: 'SWE-agent',
      parameterCounts: { '11': 405, '12': 120, '14': 122 },
      metrics: { precision: [1, 100], recall: [2, 100] },
      supplements: [
        {
          anchor: 'A3.T7',
          digest: '7ec4bb1d24d5ff05bbcb',
          rows: [10, 11, 12, 13, 14],
          model: 0,
          metrics: { author: [3, 100], ap: [1, 100], ar: [2, 100], ndcg: 4 },
          labels: {
            'GPT-5.4': 'w/ GPT-5.4',
            'Llama 3.1 405B Instruct': 'w/ Llama 3.1 405B Instruct',
            'GPT-OSS-120B': 'w/ GPT-OSS-120B',
            'MiniMax-M2.5': 'w/ MiniMax-M2.5',
            'Qwen3.5-122B-A10B': 'w/ Qwen3.5-122B-A10B',
          },
          figureDigest: 'af2cdc8b95d25d2189fa',
        },
        {
          anchor: 'A3.T8',
          digest: 'b3c46ac03cd589449c74',
          rows: [10, 11, 12, 13, 14],
          model: 0,
          metrics: { reviewer: [3, 100], rp: [1, 100], rr: [2, 100] },
          labels: {
            'GPT-5.4': 'w/ GPT-5.4',
            'Llama 3.1 405B Instruct': 'w/ Llama 3.1 405B Instruct',
            'GPT-OSS-120B': 'w/ GPT-OSS-120B',
            'MiniMax-M2.5': 'w/ MiniMax-M2.5',
            'Qwen3.5-122B-A10B': 'w/ Qwen3.5-122B-A10B',
          },
          figureDigest: '017feda8a282b0623819',
        },
        {
          anchor: 'A3.SS2.tab1',
          digest: '55104cee36ae5a7a3d31',
          rows: [10, 11, 12, 13, 14],
          model: 0,
          metrics: { year2324: [1, 100], year25: [2, 100] },
          labels: {
            'GPT-5.4': 'w/ GPT-5.4',
            'Llama 3.1 405B Instruct': 'w/ Llama 3.1 405B Instruct',
            'GPT-OSS-120B': 'w/ GPT OSS 120B',
            'MiniMax-M2.5': 'w/ MiniMax M2.5',
            'Qwen3.5-122B-A10B': 'w/ Qwen 3.5 122B',
          },
          figureDigest: '9835813866eb9bb2636e',
        },
      ],
    },
  ],
};
const paper = publishedArxiv(config);
// Additional published values in Table 12. Check this HTML fragment as well as the table digests.
const extra: Array<Pick<LeaderboardRow, 'score' | 'agentOrg' | 'metrics' | 'cost' | 'tokens'>> = [
  { score: 35.0, metrics: { accepted: 32.0, rejected: 39.0 } },
  { score: 27.0, metrics: { accepted: 25.0, rejected: 23.0 } },
  { score: 29.0, metrics: { accepted: 21.0, rejected: 34.0 } },
  { score: 26.0, metrics: { accepted: 31.0, rejected: 33.0 } },
  { score: 31.0, metrics: { accepted: 26.0, rejected: 33.0 } },
  { score: 30.0, metrics: { accepted: 31.0, rejected: 33.0 } },
  { score: 30.0, metrics: { accepted: 28.0, rejected: 30.0 } },
  { score: 35.0, metrics: { accepted: 27.0, rejected: 39.0 } },
  { score: 23.0, metrics: { accepted: 27.0, rejected: 30.0 } },
  { score: 17.0, metrics: { accepted: 21.0, rejected: 27.0 } },
  { score: 19.0, metrics: { accepted: 21.0, rejected: 32.0 } },
  { score: 30.0, metrics: { accepted: 28.0, rejected: 30.0 } },
];
export default {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    const start = '<figure id="A3.T12"';
    const end = '</figure>';
    const at = html.indexOf(start);
    const until = html.indexOf(end, at);
    if (
      at < 0 ||
      at !== html.lastIndexOf(start) ||
      until < at ||
      createHash('sha256')
        .update(html.slice(at, until + end.length))
        .digest('hex') !== '22be1c7058d0f0049e4877d08c86ebf7f5e446594b438aaca6b87280092817f8'
    ) {
      throw new Error('Review changed paper supplement A3.T12');
    }
    const rows = publishedRows(html, config.blocks);
    if (rows.length !== extra.length) throw new Error('Unexpected paper row count');
    for (const [i, row] of rows.entries()) {
      const { score, metrics, ...fields } = extra[i];
      if (Math.abs(score - row.score) > 1e-9) throw new Error('Review supplement at row ' + i);
      for (const key of Object.keys(fields)) if (key in row) throw new Error('Repeated field ' + key);
      for (const key of Object.keys(metrics ?? {}))
        if (row.metrics?.[key] !== undefined) throw new Error('Repeated measure ' + key);
      Object.assign(row, fields);
      if (metrics) row.metrics = { ...row.metrics, ...metrics };
    }
    return rows;
  },
};
