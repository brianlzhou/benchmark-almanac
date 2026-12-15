// The SVAMP study reports MAWPS separately. Only the MAWPS column measures this benchmark.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';
import type { Leaderboard } from './types.ts';

const feed = 'https://arxiv.org/html/2103.07191';
const fullTextDigest = '1a708ae1edc7060145dd2b3e326c1a796f09f0697106ccd1e8c0c05f40083939';
const host = 'Patel, Bhattamishra and Goyal (SVAMP study)';
const scratch = 'SVAMP study, five-fold cross-validation, trained from scratch';
const pretrained = 'SVAMP study, five-fold cross-validation, RoBERTa embeddings';
const table2 = {
  anchor: 'S3.T2',
  digest: '991c73ac315e22b42f27',
  figureDigest: 'c69e442902280d8224dc',
  model: 0,
  score: 1,
};
const blocks: Parameters<typeof publishedRows>[1] = [
  { ...table2, rows: [1, 3, 5], names: { 1: 'Seq2Seq', 3: 'GTS', 5: 'Graph2Tree' }, setting: scratch },
  {
    ...table2,
    rows: [2, 4, 6],
    names: { 2: 'Seq2Seq', 4: 'GTS', 6: 'Graph2Tree' },
    setting: pretrained,
    supplements: [
      {
        anchor: 'S4.T3',
        digest: '2ab02689a0cd69010746',
        figureDigest: 'e9ebf9c9618a74b19470',
        model: 0,
        rows: [1, 2, 3],
        labels: { 'Seq2Seq (R)': 'Seq2Seq', 'GTS (R)': 'GTS', 'Graph2Tree (R)': 'Graph2Tree' },
        metrics: { questionRemoved: 1 },
      },
      {
        anchor: 'S4.T4',
        digest: 'eb05ee18a692fb626a88',
        figureDigest: 'afdaf992cf9e7eeb4fe6',
        model: 0,
        rows: [2, 3, 4],
        labels: { 'Seq2Seq (R)': 'Seq2Seq', 'GTS (R)': 'GTS', 'Graph2Tree (R)': 'Graph2Tree' },
        metrics: { easyForModel: 1, hardForModel: 2 },
      },
    ],
  },
  {
    anchor: 'S4.T5',
    digest: 'e33dc04503b2212dbd0c',
    figureDigest: 'c94e5a1da0487f3bed0e',
    model: 0,
    score: 1,
    rows: [1, 2],
    names: { 1: 'FFN + LSTM Decoder', 2: 'FFN + LSTM Decoder' },
    settings: { 1: scratch, 2: 'SVAMP study, five-fold cross-validation, non-contextual RoBERTa embeddings' },
  },
  {
    anchor: 'A1.T16',
    digest: 'b36d7be2d30a0611a5c1',
    figureDigest: 'd7447b02565b6e3f7bb5',
    model: 0,
    score: 1,
    rows: [1, 2],
    names: { 1: 'Transformer', 2: 'Transformer' },
    settings: { 1: scratch, 2: pretrained },
  },
];
const board: Leaderboard = {
  benchmark: 'mawps',
  static: 'paper',
  url: 'https://arxiv.org/abs/2103.07191',
  feed,
  host,
  terms:
    'The public SVAMP paper by Patel, Bhattamishra and Goyal reports these MAWPS results in Tables 2–5 and 16 and section 5.1.',
  headline:
    'Execution accuracy compares the calculated answer with the annotated answer on 2,373 one-unknown problems. The authors report five-fold results and a separate transfer experiment. Each model defines its own Easy and Hard sets by success without the question.',
  // The subsets in Table 4 vary by model. They are diagnostics, not shared test partitions.
  stats: {
    questionRemoved: { name: 'Accuracy without the question', unit: '%', better: 'higher' },
    easyForModel: { name: 'Accuracy on the model’s Easy set', unit: '%', better: 'higher' },
    hardForModel: { name: 'Accuracy on the model’s Hard set', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    // Also pin the split definitions, training conditions and transfer result outside the tables.
    if (createHash('sha256').update(html).digest('hex') !== fullTextDigest) throw new Error('MAWPS comparison paper changed');
    const rows = publishedRows(html, blocks);
    const transfer = [
      ...html.matchAll(/when we train a Graph2Tree model on ASDiv-A, it achieves (\d+(?:\.\d+)?)% accuracy on MAWPS\./g),
    ];
    if (transfer.length !== 1 || rows.length !== 10) throw new Error('MAWPS transfer comparison or table count changed');
    rows.push({
      model: 'Graph2Tree',
      score: Number(transfer[0][1]),
      setting: 'SVAMP study, trained on ASDiv-A, tested on MAWPS (embeddings unspecified)',
    });
    return rows.map((row) => ({ ...row, submitter: host }));
  },
};
export default board;
