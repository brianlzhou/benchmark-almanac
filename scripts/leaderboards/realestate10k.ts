import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';

const feed = 'https://arxiv.org/html/2508.10104v1';
const board: Leaderboard = {
  benchmark: 'realestate10k',
  static: 'paper',
  host: 'Siméoni et al. (DINOv3)',
  url: feed + '#S6.T13.st1',
  feed,
  terms: 'Siméoni et al., DINOv3, arXiv:2508.10104v1, Table 13(a), public HTML under the arXiv non-exclusive license.',
  headline: 'Siméoni et al. report camera pose AUC@30 on RealEstate10K under the VGGT evaluation protocol.',
  async fetch() {
    const html = await paperHtml(feed);
    // Section 6.3.4 identifies Re10K, the protocol and the backbone swap. D.12 specifies the two runs.
    const context = html.match(/<div id="(?:S6\.SS3\.SSS4\.Px[12]|A4\.SS12\.SSS0\.Px1)\.p1"[^>]*>[\s\S]*?<\/div>/g);
    if (
      !html.includes('href="/abs/2508.10104v1"') ||
      (html.match(/id="S6\.T13\.st1"/g) ?? []).length !== 1 ||
      context?.length !== 3 ||
      createHash('sha256').update(context.join('\n')).digest('hex') !==
        'e1f3583435881d3e4b6381bb26493d0595f0e23281cdada08c9e5e809409dbc1'
    ) throw new Error('Review DINOv3 sections 6.3.4 and D.12 for the Re10K protocol');
    // The first nested panel shares the outer caption and anchor. CO3Dv2 is a separate dataset.
    return publishedRows(html, [{
      anchor: 'S6.T13',
      digest: 'b2fc621024b6a2fed93d',
      figureDigest: '58e7e92332355dfeb049',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: 1,
      settings: {
        6: 'DINOv2 ViT-L/14, 518×518',
        7: 'VGGT with ViT-L/16, 592×592, four intermediate layers',
      },
    }]);
  },
};
export default board;
