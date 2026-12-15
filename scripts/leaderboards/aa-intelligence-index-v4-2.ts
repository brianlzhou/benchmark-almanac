import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';

const feed = 'https://arxiv.org/html/2609.09113';
const board: Leaderboard = {
  benchmark: 'aa-intelligence-index-v4-2',
  static: 'paper',
  host: 'Tan et al. (SAEScientist-Bench)',
  url: feed + '#A5.T27',
  feed,
  terms: 'Tan, He, Zhao and Liu, SAEScientist-Bench, arXiv:2609.09113v2, Table 27, public HTML under the arXiv non-exclusive license.',
  headline: 'Tan et al. report Artificial Analysis Intelligence Index v4.2 scores for four models at high reasoning effort.',
  async fetch() {
    const html = await paperHtml(feed);
    // The caption omits the edition. E.1 identifies v4.2 and explicitly points to this table.
    const context = html.match(/<div id="A5\.SS1\.p1"[^>]*>[\s\S]*?<\/div>/g);
    if (
      !html.includes('href="/abs/2609.09113v2"') ||
      (html.match(/id="A5\.T27"/g) ?? []).length !== 1 ||
      context?.length !== 1 ||
      createHash('sha256').update(context[0]).digest('hex') !==
        '65a9354e7f37f9122966e4dfb2b0e71a15201d90f761a6a609b8232c0e9f185c'
    ) throw new Error('Review the edition and reasoning effort in SAEScientist-Bench Appendix E.1');
    // The adjacent Overall column measures SAEScientist-Bench. Only AA Index belongs here.
    return publishedRows(html, [{
      anchor: 'A5.T27',
      digest: 'dbcf96ff599648a8df11',
      figureDigest: '3959a6e0ed7339da1019',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 1,
      setting: 'High reasoning effort',
    }]);
  },
};
export default board;
