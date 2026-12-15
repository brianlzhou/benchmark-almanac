// Meta, DINOv3 §6.3.3 and Appendix D.11. Table 12 reports ScanNet depth error on
// the Ke et al. evaluation split. Table 13(c) is a different view-matching task.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';
import { tables } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2508.10104v1';
const setup = 'Zero-shot scale-invariant depth, Ke et al. split';
const tuned = setup + ', fine-tuned backbone';

export function parsePaper(html: string): LeaderboardRow[] {
  for (const item of [
    '<title>DINOv3</title>', 'our flagship DINOv3 7B model', 'id="S6.SS3.SSS3.Px2.p1.1"',
    'ScanNet (from <cite class="ltx_cite ltx_citemacro_citet"><a href="#bib.bib103" title="" class="ltx_ref">Ke et al. (2025)</a></cite>)',
    'the zero-shot scale-invariant depth setup', 'absolute relative error (ARel) (lower is better)',
    'in the ensemble version', 'The backbone is kept frozen throughout training', 'DINOv3 7B/16 backbone',
    'We train the model on the dataset of DAv2',
  ]) {
    if (!html.includes(item)) throw new Error('ScanNet depth protocol changed: ' + item);
  }
  // Figure 16(a) reports the size of the named DINOv3 model. The DPT head
  // used in this depth evaluation is separate from the frozen encoder.
  const sizes = tables(html).filter(t => t[1]?.[1]?.attrs.id === 'S7.F16.sf1.3.2.2');
  const vit = sizes[0]?.filter(r => r[0]?.text === 'ViT-7B');
  if (sizes.length !== 1 || sizes[0][1][1].text !== '#Params' || vit?.length !== 1 || vit[0][1]?.text !== '6716M')
    throw new Error('DINOv3 Figure 16(a) changed');
  // Keep the published ARel scale. The fourth pair of columns gives the error
  // and delta-1 accuracy. DAv2 (ViT-g) has no ScanNet measurements.
  return publishedRows(html, [{
    anchor: 'S6.T12', digest: '7bb670228ae5424c2e77', figureDigest: '556b8a57a28e6f73be12',
    rows: [2, 3, 4, 5, 6, 8], model: 0, score: 12, metrics: { delta1: 13 },
    parameterCounts: { 8: Number(vit[0][1].text.slice(0, -1)) / 1000 },
    setting: tuned,
    settings: {
      6: tuned + ', ensemble',
      8: setup + ', frozen ViT-7B/16 (encoder parameters only) with DPT head trained on DAv2 synthetic data',
    },
  }]);
}

export default {
  benchmark: 'scannet', static: 'paper', feed, url: feed + '#S6.T12',
  host: 'Meta',
  terms: 'Meta publishes this comparison in the DINOv3 paper, Table 12. ' + PAPER_TERMS,
  headline: 'Meta reports absolute relative error (ARel) for zero-shot monocular depth on the ScanNet split from Ke et al. Lower is better.',
  aliases: { DINOv3: 'dinov3-vit-7b' },
  stats: { delta1: { name: 'δ₁ accuracy', unit: '%', better: 'higher' } },
  async fetch() { return parsePaper(await paperHtml(feed)); },
} satisfies Leaderboard;
