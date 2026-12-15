// Arias-Duart et al., Appendix E. The authors give eleven full-task measures.
// Use Table 14's first measure. The paper does not designate a primary metric.
// Appendix B.2 links the printed Llama 3.1 8B row to Llama 3 8B. Omit that row throughout.
import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';
// A change in the published protocol can alter the meaning of unchanged scores.
function checkProtocol(html: string) {
  if (!html.includes('arXiv:2502.06666v1 [')) throw new Error('Changed paper edition');
  const anchors = [
    ['figure', 'S0.T1', 'fa9d5d9944962833c103a9bd6f823e9f233abbddacffe9cf9ac3296e86c05f55'],
    ['p', 'S2.I1.i4.p1.1', 'bb397449cc902a334de0c387c8f2e708e4b2c4ecd891ab4a9997a7359049775f'],
    ['p', 'S6.p2.1', 'a689a08bcb8e71b2b939fc87369cd90387c486b9cb5682a9ef1a4ba492ac12a0'],
    ['p', 'S6.p4.1', 'c10a6dc7034f784008f1d9b9b1b7382bb10caa76e456232383815cb57c571d13'],
    ['p', 'A2.SS2.p1.1', 'aa6dae88b010b5415a1575a40eb22c2a26318942f99e6942978e7752e244fc84'],
  ];
  for (const [tag, id, digest] of anchors) {
    const start = '<' + tag + ' id="' + id + '"';
    const close = '</' + tag + '>';
    const pos = html.indexOf(start);
    const end = html.indexOf(close, pos);
    if (
      pos < 0 ||
      end < 0 ||
      pos !== html.lastIndexOf(start) ||
      createHash('sha256')
        .update(html.slice(pos, end + close.length))
        .digest('hex') !== digest
    )
      throw new Error('Changed evaluation protocol at ' + id);
  }
}

const feed = 'https://arxiv.org/html/2502.06666';

const rows = [3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14];
const plusMinus = (name: string) => ({ name: name + ' (reported ±)', unit: 'score' });
const board: Leaderboard = {
  benchmark: 'medtext',
  static: 'paper',
  feed,
  terms: 'Arias-Duart et al., Tables 9, 11 and 14. See https://arxiv.org/abs/2502.06666 for the paper and license.',
  headline:
    'Arias-Duart et al. evaluated BI55/MedText in English without chat templates. The headline uses BERTScore, the first measure in Table 14.',
  reference: ['lm-evaluation-harness'],
  stats: {
    bertScorePM: plusMinus('BERTScore'),
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    bleuPM: plusMinus('BLEU'),
    bleurt: { name: 'BLEURT', unit: 'score', better: 'higher' },
    bleurtPM: plusMinus('BLEURT'),
    moverScore: { name: 'MoverScore', unit: 'score', better: 'higher' },
    moverScorePM: plusMinus('MoverScore'),
    rouge1: { name: 'ROUGE-1', unit: 'score', better: 'higher' },
    rouge1PM: plusMinus('ROUGE-1'),
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rouge2PM: plusMinus('ROUGE-2'),
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    rougeLPM: plusMinus('ROUGE-L'),
    prometheus: { name: 'Prometheus-7B-v2.0 judge', unit: 'score', better: 'higher' },
    prometheusPM: plusMinus('Prometheus-7B-v2.0 judge'),
    bitsPerByte: { name: 'Bits per byte', unit: 'score', better: 'lower' },
    bytePerplexity: { name: 'Byte perplexity', unit: 'score', better: 'lower' },
    wordPerplexity: { name: 'Word perplexity', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    checkProtocol(html);
    return publishedRows(html, [
      {
        anchor: 'A5.T14',
        digest: '86f163eeccc4c1eef84c',
        figureDigest: '13a585095df305f66085',
        rows,
        model: 0,
        score: 1,
        harness: 'lm-evaluation-harness',
        setting: 'English, no chat template',
        metrics: {
          bertScorePM: [1, 1, 'std'],
          bleu: 2,
          bleuPM: [2, 1, 'std'],
          bleurt: 3,
          bleurtPM: [3, 1, 'std'],
          moverScore: 4,
          moverScorePM: [4, 1, 'std'],
          rouge1: 5,
          rouge1PM: [5, 1, 'std'],
          rouge2: 6,
          rouge2PM: [6, 1, 'std'],
          rougeL: 7,
          rougeLPM: [7, 1, 'std'],
        },
        supplements: [
          {
            anchor: 'A5.T11',
            digest: '238e3a8d8c0b7ebf414d',
            figureDigest: 'd66789a29352872216d4',
            rows,
            model: 0,
            metrics: { prometheus: 5, prometheusPM: [5, 1, 'std'] },
          },
          {
            anchor: 'A5.T9',
            digest: '3c5f409168759151638e',
            figureDigest: '02a7ef7242914edddc72',
            rows,
            model: 0,
            metrics: { bitsPerByte: 1, bytePerplexity: 2, wordPerplexity: 3 },
          },
        ],
      },
    ]);
  },
  host: 'Arias-Duart et al.',
  url: 'https://arxiv.org/html/2502.06666#A5.T14',
};
export default board;
