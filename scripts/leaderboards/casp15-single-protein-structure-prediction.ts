import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, fields, checked } from '../lib/boards/project-site-tables.ts';

const feed = 'https://predictioncenter.org/casp15/zscores_final.cgi?formula=assessors';

const board: Leaderboard = {
  benchmark: 'casp15-single-protein-structure-prediction', url: feed, feed,
  terms: 'The Protein Structure Prediction Center publishes these CASP15 group standings. The site terms apply.',
  headline: 'The CASP15 assessors rank each group’s first models across all domains by cumulative Z-score with a zero cutoff.',
  stats: {
    domains: { name: 'Domains submitted', unit: 'count' },
    sumMinus2: { name: 'Cumulative Z-score, −2 cutoff', unit: 'score', better: 'higher' },
    rankMinus2: { name: 'Cumulative rank, −2 cutoff', unit: 'count', better: 'lower' },
    avgMinus2: { name: 'Mean Z-score, −2 cutoff', unit: 'score', better: 'higher' },
    avgRankMinus2: { name: 'Mean rank, −2 cutoff', unit: 'count', better: 'lower' },
    rankZero: { name: 'Cumulative rank, zero cutoff', unit: 'count', better: 'lower' },
    avgZero: { name: 'Mean Z-score, zero cutoff', unit: 'score', better: 'higher' },
    avgRankZero: { name: 'Mean rank, zero cutoff', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const html = await fetchText(feed);
    for (const [key, mode] of Object.entries({ model_type: 'first', gr_type: 'all', asformula: 'casp15' })) {
      if (!new RegExp('name="' + key + '"\\s+value="' + mode + '"\\s+checked').test(html))
        throw new Error('Changed CASP15 ranking options');
    }
    // The results table is nested in the site's layout tables.
    const table = html.match(/<table\b[^>]*id="table_results"[\s\S]*?<\/table>/i)?.[0] ?? '';
    const data = siteTable(table,
      '#|GR code|GR name|Domains Count|SUM Zscore (>-2.0)|Rank SUM Zscore (>-2.0)|AVG Zscore (>-2.0)|Rank AVG Zscore (>-2.0)|SUM Zscore (>0.0)|Rank SUM Zscore (>0.0)|AVG Zscore (>0.0)|Rank AVG Zscore (>0.0)');
    return checked(data.map((r) => ({
      model: r[1].text + ' ' + r[2].text, submitter: r[2].text, score: value(r[8].text),
      metrics: fields(Object.keys(board.stats!), [...r.slice(3, 8), ...r.slice(9)]),
    })), 0);
  },
};
export default board;
