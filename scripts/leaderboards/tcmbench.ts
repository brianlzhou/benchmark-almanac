// Check the full source for additional cells outside the standard table layout.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const spec: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'tcmbench',
  paper: '2406.01126',
  terms:
    'Results from Table 4, Table 6 of arXiv:2406.01126. The paper lists the arXiv.org perpetual non-exclusive license. Additional values come from Table 5.',
  headline:
    'Table 4 gives total accuracy (%) across TCMBench question types. Table 6 scores explanations for the 1,300 questions with reference analyses.',
  parts: {
    a1A2: { name: 'A1/A2', unit: '%', better: 'higher', group: 'Question type' },
    a3ZeroShot: { name: 'A3 (zero-shot)', unit: '%', better: 'higher', group: 'Question type' },
    a3FewShot: { name: 'A3 (few-shot)', unit: '%', better: 'higher', group: 'Question type' },
    b1: { name: 'B1', unit: '%', better: 'higher', group: 'Question type' },
  },
  stats: {
    rouge1: { name: 'ROUGE-1 · Analysis subset', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L · Analysis subset', unit: '%', better: 'higher' },
    sari: { name: 'SARI · Analysis subset', unit: '%', better: 'higher' },
    bert: { name: 'BERTScore · Analysis subset', unit: '%', better: 'higher' },
    bart: { name: 'BARTScore · Analysis subset', unit: 'score', better: 'higher' },
    tcm: { name: 'TCMScore · Analysis subset', unit: '%', better: 'higher' },
    noCot: { name: 'A1/A2 without chain of thought', unit: '%', better: 'higher' },
    repeat: { name: 'A1/A2 without chain of thought, five answers', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '1d26cbf1e10ed13d698c',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: [5, 100],
      figureDigest: 'aa39edd5f5626c1d2c65',
      names: {
        '1': 'Chinese LlaMa 7B',
        '2': 'HuaTuo 7B',
        '3': 'ZhongJing-TCM 7B',
        '4': 'ChatGLM (130B, per TCMBench)',
        '5': 'ChatGPT (snapshot unspecified)',
        '6': 'GPT-4 (snapshot unspecified)',
      },
      setting: 'Chain of thought',
      weightRows: { '1': true, '2': true, '3': true, '4': true, '5': false, '6': false },
      parameterCounts: { '1': 7, '2': 7, '3': 7, '4': 130 },
      metrics: { a1A2: [1, 100], a3ZeroShot: [2, 100], a3FewShot: [3, 100], b1: [4, 100] },
      supplements: [
        {
          anchor: 'S4.T6',
          digest: '1b953c740c58bbd5cfae',
          rows: [3, 2, 1, 4, 5, 6],
          model: 0,
          metrics: { rouge1: 1, rougeL: 2, sari: 3, bert: 4, bart: 5, tcm: 6 },
          figureDigest: '0395a0e668f7ead4b931',
        },
      ],
    },
  ],
};
const additions: (Pick<LeaderboardRow, 'model' | 'low' | 'high' | 'metrics'> & { index: number })[] = [
  { index: 5, model: 'GPT-4 (snapshot unspecified)', metrics: { noCot: 54.75, repeat: 54.75 } },
  { index: 1, model: 'HuaTuo 7B', metrics: { noCot: 18.5, repeat: 18.56 } },
];
const board: Leaderboard = {
  ...publishedArxiv(spec),
  async fetch() {
    const html = await paperHtml(board.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'a6add39816b14937c4fec47133ed38b13b340f8d4a85072851fa13df9be6c9d8'
    )
      throw Error('Paper changed. Recheck the extra cells.');
    const rows = publishedRows(html, spec.blocks);
    for (const { index, model, metrics, ...bounds } of additions) {
      const row = rows[index];
      if (!row || row.model !== model) throw Error('Mismatched supplemental row');
      for (const k of Object.keys(metrics ?? {}))
        if (row.metrics?.[k] !== undefined) throw Error('Duplicate supplemental field');
      Object.assign(row, bounds);
      if (metrics) row.metrics = { ...row.metrics, ...metrics };
    }
    return rows.concat([]);
  },
};
export default board;
