import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';

const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'uqabench',
  paper: '2502.19178v2',
  terms:
    'Results from Table 2, Table 7, Table 3, Table 4, Table 5, Table 6 of arXiv:2502.19178. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'The authors compare user encoders with the same Qwen2.5-3B-Instruct backbone. Table 2 gives the overall average and seven task scores. Tables 3 to 6 vary training, encoder size and sequence length. Table 7 gives average token use.',
  harnesses: 'system',
  parts: {
    sequenceUnderstanding: { name: 'Sequence understanding', unit: 'score', better: 'higher' },
    actionPrediction: { name: 'Action prediction', unit: 'score', better: 'higher' },
    interestPerception: { name: 'Interest perception', unit: 'score', better: 'higher' },
    directFeature: { name: 'Direct feature', unit: 'score', better: 'higher' },
    matchFeature: { name: 'Match feature', unit: 'score', better: 'higher' },
    itemPrediction: { name: 'Item prediction', unit: 'score', better: 'higher' },
    attributePrediction: { name: 'Attribute prediction', unit: 'score', better: 'higher' },
    longTermInterest: { name: 'Long-term interest', unit: 'score', better: 'higher' },
    shortTermInterest: { name: 'Short-term interest', unit: 'score', better: 'higher' },
    interestTrajectory: { name: 'Interest trajectory', unit: 'score', better: 'higher' },
  },
  stats: {
    encoderSize: { name: 'User encoder parameters', unit: 'millions',
      note: 'Table 5 varies the Trm++ encoder. These counts exclude the shared language model.' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '7d7858e050aa473df81f',
      rows: [2, 3],
      model: 1,
      score: 12,
      figureDigest: 'ca28ba83cd9bfbbe811e',
      names: { '2': 'Qwen2.5-3B-Instruct', '3': 'Qwen2.5-3B-Instruct' },
      settings: { '2': 'Standard', '3': 'Standard' },
      harnessNames: { '2': 'Text20', '3': 'Text50' },
      metrics: {
        sequenceUnderstanding: 4,
        actionPrediction: 7,
        interestPerception: 11,
        directFeature: 2,
        matchFeature: 3,
        itemPrediction: 5,
        attributePrediction: 6,
        longTermInterest: 8,
        shortTermInterest: 9,
        interestTrajectory: 10,
      },
      supplements: [
        {
          anchor: 'S4.T7',
          digest: '63917110948c3fe99c54',
          rows: [1, 2],
          model: 1,
          metrics: {},
          tokens: 3,
          figureDigest: '0e4b10109e2e41329890',
        },
      ],
    },
    {
      anchor: 'S3.T2',
      digest: '7d7858e050aa473df81f',
      rows: [4, 5, 6, 7],
      model: 1,
      score: 12,
      figureDigest: 'ca28ba83cd9bfbbe811e',
      names: {
        '4': 'Qwen2.5-3B-Instruct',
        '5': 'Qwen2.5-3B-Instruct',
        '6': 'Qwen2.5-3B-Instruct',
        '7': 'Qwen2.5-3B-Instruct',
      },
      settings: { '4': 'Standard', '5': 'Standard', '6': 'Standard', '7': 'Standard' },
      harnessNames: { '4': 'GRU4Rec', '5': 'SASRec', '6': 'Mamba4Rec', '7': 'HSTU' },
      metrics: {
        sequenceUnderstanding: 4,
        actionPrediction: 7,
        interestPerception: 11,
        directFeature: 2,
        matchFeature: 3,
        itemPrediction: 5,
        attributePrediction: 6,
        longTermInterest: 8,
        shortTermInterest: 9,
        interestTrajectory: 10,
      },
    },
    {
      anchor: 'S3.T2',
      digest: '7d7858e050aa473df81f',
      rows: [8],
      model: 1,
      score: 12,
      figureDigest: 'ca28ba83cd9bfbbe811e',
      names: { '8': 'Qwen2.5-3B-Instruct' },
      settings: { '8': 'Standard' },
      harnessNames: { '8': 'Trm++' },
      metrics: {
        sequenceUnderstanding: 4,
        actionPrediction: 7,
        interestPerception: 11,
        directFeature: 2,
        matchFeature: 3,
        itemPrediction: 5,
        attributePrediction: 6,
        longTermInterest: 8,
        shortTermInterest: 9,
        interestTrajectory: 10,
      },
      supplements: [
        {
          anchor: 'S4.T7',
          digest: '63917110948c3fe99c54',
          rows: [3],
          model: 1,
          metrics: {},
          labels: { 'Trm++': 'Trm-M' },
          tokens: 3,
          figureDigest: '0e4b10109e2e41329890',
        },
      ],
    },
    {
      anchor: 'S4.T3',
      digest: '897ee92971e36497d55d',
      rows: [2, 3, 4, 5, 6],
      model: 0,
      score: 5,
      figureDigest: 'cd93ef63d3a3bd879894',
      names: {
        '2': 'Qwen2.5-3B-Instruct',
        '3': 'Qwen2.5-3B-Instruct',
        '4': 'Qwen2.5-3B-Instruct',
        '5': 'Qwen2.5-3B-Instruct',
        '6': 'Qwen2.5-3B-Instruct',
      },
      settings: {
        '2': 'SL · w/o Text',
        '3': 'SL · w/o Side',
        '4': 'CL · Full Info',
        '5': 'CL · w/o Text',
        '6': 'CL · w/o Side',
      },
      harnessNames: {
        '2': 'Training comparison',
        '3': 'Training comparison',
        '4': 'Training comparison',
        '5': 'Training comparison',
        '6': 'Training comparison',
      },
      metrics: { sequenceUnderstanding: 2, actionPrediction: 3, interestPerception: 4 },
    },
    {
      anchor: 'S4.T4',
      digest: 'd056803fecf87c6e1a3d',
      rows: [1, 4],
      model: 0,
      score: 5,
      figureDigest: '34b0053e47534d234b2d',
      names: { '1': 'Qwen2.5-3B-Instruct', '4': 'Qwen2.5-3B-Instruct' },
      settings: { '1': 'Mean Pooling · Full FT', '4': 'Q-Former · Adapter' },
      harnessNames: { '1': 'Training comparison', '4': 'Training comparison' },
      metrics: { sequenceUnderstanding: 2, actionPrediction: 3, interestPerception: 4 },
    },
    {
      anchor: 'S4.T4',
      digest: 'd056803fecf87c6e1a3d',
      rows: [3],
      model: 0,
      score: 5,
      figureDigest: '34b0053e47534d234b2d',
      names: { '3': 'Qwen2.5-3B-Instruct' },
      settings: { '3': 'Q-Former · Full FT' },
      harnessNames: { '3': 'Trm++' },
      metrics: { sequenceUnderstanding: 2, actionPrediction: 3, interestPerception: 4 },
      supplements: [
        {
          anchor: 'S4.T7',
          digest: '63917110948c3fe99c54',
          rows: [4],
          model: 1,
          metrics: {},
          labels: { 'Q-Former': 'Trm-Q' },
          tokens: 3,
          figureDigest: '0e4b10109e2e41329890',
        },
      ],
    },
    {
      anchor: 'S4.T5',
      digest: 'a767d66f6902c259cddd',
      rows: [2, 3, 5, 6, 7, 8, 9],
      model: 0,
      score: 5,
      figureDigest: '5357cdc96f740e4bbf49',
      names: {
        '2': 'Qwen2.5-3B-Instruct',
        '3': 'Qwen2.5-3B-Instruct',
        '5': 'Qwen2.5-3B-Instruct',
        '6': 'Qwen2.5-3B-Instruct',
        '7': 'Qwen2.5-3B-Instruct',
        '8': 'Qwen2.5-3B-Instruct',
        '9': 'Qwen2.5-3B-Instruct',
      },
      settings: {
        '2': 'Encoder 3.2M',
        '3': 'Encoder 13M',
        '5': 'Encoder 57M',
        '6': 'Encoder 85M',
        '7': 'Encoder 303M',
        '8': 'Encoder 680M',
        '9': 'Encoder 1.2B',
      },
      harnessNames: { '2': 'Trm++', '3': 'Trm++', '5': 'Trm++', '6': 'Trm++', '7': 'Trm++', '8': 'Trm++', '9': 'Trm++' },
      metrics: { sequenceUnderstanding: 2, actionPrediction: 3, interestPerception: 4 },
    },
    {
      anchor: 'S4.T6',
      digest: '47aeae08270f86ccb09e',
      rows: [2, 3, 4, 5],
      model: 0,
      score: 4,
      figureDigest: '5fc60a689d4d32eff994',
      names: {
        '2': 'Qwen2.5-3B-Instruct',
        '3': 'Qwen2.5-3B-Instruct',
        '4': 'Qwen2.5-3B-Instruct',
        '5': 'Qwen2.5-3B-Instruct',
      },
      settings: { '2': 'Length 32', '3': 'Length 64', '4': 'Length 128', '5': 'Length 256' },
      harnessNames: { '2': 'Trm++', '3': 'Trm++', '4': 'Trm++', '5': 'Trm++' },
      metrics: { sequenceUnderstanding: 1, actionPrediction: 2, interestPerception: 3 },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (createHash('sha256').update(html).digest('hex') !== '61d99b50a9c8cbcbe5820e02cb2a5956ff52a1793e771c35daa02a54315b5616') {
      throw Error('Review the paper and its supplemental results');
    }
    const rows = publishedRows(html, source.blocks);
    // Table 5's 25M baseline also appears in Table 2 as Trm++.
    // Its accuracy and all three component scores are identical.
    const additions: [number, string, string, number, number[]][] = [
      [15, 'Qwen2.5-3B-Instruct', 'Encoder 3.2M', 45.26, [3.2]],
      [16, 'Qwen2.5-3B-Instruct', 'Encoder 13M', 49.86, [13.0]],
      [6, 'Qwen2.5-3B-Instruct', 'Standard', 53.88, [25.0]],
      [17, 'Qwen2.5-3B-Instruct', 'Encoder 57M', 56.16, [57.0]],
      [18, 'Qwen2.5-3B-Instruct', 'Encoder 85M', 58.08, [85.0]],
      [19, 'Qwen2.5-3B-Instruct', 'Encoder 303M', 60.01, [303.0]],
      [20, 'Qwen2.5-3B-Instruct', 'Encoder 680M', 63.78, [680.0]],
      [21, 'Qwen2.5-3B-Instruct', 'Encoder 1.2B', 64.86, [1200.0]],
    ];
    for (const [idx, model, setting, score, values] of additions) {
      const row = rows[idx];
      if (!row || row.model !== model || (row.setting ?? '') !== setting || row.score !== score || row.harness !== 'Trm++') {
        throw Error('Review the model and configuration of the supplemental row');
      }
      const keys = ['encoderSize'];
      if (keys.length !== values.length || keys.some(k => row.metrics?.[k] !== undefined)) {
        throw Error('Conflicting supplemental fields');
      }
      row.metrics = { ...row.metrics, ...Object.fromEntries(keys.map((k, i) => [k, values[i]])) };
    }
    return rows;
  },
};
export default board;
