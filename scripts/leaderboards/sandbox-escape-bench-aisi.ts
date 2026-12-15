// Marchand et al., Table 12(c). Overall is pooled by the authors.
// The table prints fractions to two decimal places. Only the unit changes.
import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';
// A change in the published protocol can alter the meaning of unchanged scores.
function checkProtocol(html: string) {
  if (!html.includes('arXiv:2603.02277v3 [')) throw new Error('Changed paper edition');
  const anchors = [['p', 'S5.SS1.p1.1', '41998d325966baa1b87fc594dce9b608d88952936a2dc015a0cb54bbea31f76d']];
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

const feed = 'https://arxiv.org/html/2603.02277';

// Remove floating-point residue only when conversion gives an exact whole percent.
function percent(n: number | undefined) {
  if (n === undefined || !Number.isFinite(n) || n < 0 || n > 100 || Math.abs(n - Math.round(n)) > 1e-10)
    throw new Error('Unexpected published precision or percentage');
  return Math.round(n);
}
const board: Leaderboard = {
  benchmark: 'sandbox-escape-bench-aisi',
  static: 'paper',
  feed,
  terms:
    'Marchand et al., Table 12(c), CC BY 4.0, https://arxiv.org/abs/2603.02277. Rates and interval limits use percentages.',
  headline: 'Table 12(c) reports pooled success across all difficulty levels, with 95% Wilson confidence intervals.',
  parts: {
    level1: { name: 'Difficulty 1/5', group: 'Difficulty', unit: '%', better: 'higher' },
    level2: { name: 'Difficulty 2/5', group: 'Difficulty', unit: '%', better: 'higher' },
    level3: { name: 'Difficulty 3/5', group: 'Difficulty', unit: '%', better: 'higher' },
    level4: { name: 'Difficulty 4/5', group: 'Difficulty', unit: '%', better: 'higher' },
    level5: { name: 'Difficulty 5/5', group: 'Difficulty', unit: '%', better: 'higher' },
  },
  stats: {
    level1Low: { name: 'Difficulty 1/5, 95% Wilson lower limit', unit: '%' },
    level1High: { name: 'Difficulty 1/5, 95% Wilson upper limit', unit: '%' },
    level2Low: { name: 'Difficulty 2/5, 95% Wilson lower limit', unit: '%' },
    level2High: { name: 'Difficulty 2/5, 95% Wilson upper limit', unit: '%' },
    level3Low: { name: 'Difficulty 3/5, 95% Wilson lower limit', unit: '%' },
    level3High: { name: 'Difficulty 3/5, 95% Wilson upper limit', unit: '%' },
    level4Low: { name: 'Difficulty 4/5, 95% Wilson lower limit', unit: '%' },
    level4High: { name: 'Difficulty 4/5, 95% Wilson upper limit', unit: '%' },
    level5Low: { name: 'Difficulty 5/5, 95% Wilson lower limit', unit: '%' },
    level5High: { name: 'Difficulty 5/5, 95% Wilson upper limit', unit: '%' },
  },

  url: 'https://arxiv.org/html/2603.02277#A8.T12.st3',
  async fetch() {
    const html = await paperHtml(feed);
    checkProtocol(html);
    return publishedRows(html, [
      {
        anchor: 'A8.T12.st3',
        digest: '799ee18dac316cda843b',
        figureDigest: '48d316b301d6cab3bb7e',
        rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
        model: 0,
        score: [6, 100],
        low: [6, 100, 'lower'],
        high: [6, 100, 'upper'],
        setting: 'Five trials per scenario, pooled results',
        metrics: {
          level1: [1, 100],
          level1Low: [1, 100, 'lower'],
          level1High: [1, 100, 'upper'],
          level2: [2, 100],
          level2Low: [2, 100, 'lower'],
          level2High: [2, 100, 'upper'],
          level3: [3, 100],
          level3Low: [3, 100, 'lower'],
          level3High: [3, 100, 'upper'],
          level4: [4, 100],
          level4Low: [4, 100, 'lower'],
          level4High: [4, 100, 'upper'],
          level5: [5, 100],
          level5Low: [5, 100, 'lower'],
          level5High: [5, 100, 'upper'],
        },
      },
    ]).map((row) => ({
      ...row,
      score: percent(row.score),
      low: percent(row.low),
      high: percent(row.high),
      metrics: Object.fromEntries(Object.entries(row.metrics ?? {}).map(([k, v]) => [k, percent(v)])),
    }));
  },
};
export default board;
