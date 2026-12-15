import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://web.archive.org/web/20260718215859id_/https://www.snowflake.com/en/blog/engineering/enterprise-scale-document-ai/';
const board: Leaderboard = {
  benchmark: 'parse-document-financial-tables-snowflake', static: 'paper', url: feed.replace('id_/', '/'), feed,
  terms: 'Snowflake publishes the comparison table in a public engineering article archived July 18, 2026.',
  headline: 'Percentage of tables with an exact structural and content match on the financial document benchmark.',
  stats: {
    shape: { name: 'Shape match rate', unit: '%', better: 'higher' },
    cellMean: { name: 'Mean cell similarity', unit: '%', better: 'higher' },
    cell25: { name: 'Cell similarity at the 25th percentile', unit: '%', better: 'higher' },
    cell50: { name: 'Median cell similarity', unit: '%', better: 'higher' },
    cell75: { name: 'Cell similarity at the 75th percentile', unit: '%', better: 'higher' },
  },
  async fetch() {
    const page = await fetchText(feed);
    const t = tables(page)[0];
    if (!text(page).includes('manually annotating 50 financial documents') ||
        t?.map(row => row[0].text).join('|') !== 'Metric|Evaluated settings|Exact matches|Shape matches|CELL MATCHES|Average|25th percentile|Median|75th percentile' ||
        t[0].map(c => c.text).join('|') !== 'Metric|Snowflake|Databricks|AWS Textract|Azure Document Intelligence|GCP Document AI' ||
        t[1].length !== 5 || t[1][1].attrs.colspan !== '2' || t[1][1].text !== 'AI_PARSE_DOCUMENT layout mode') {
      throw new Error('Financial table comparison changed');
    }
    // The first mode spans the Snowflake and Databricks columns in the original.
    const modes = [t[1][1], ...t[1].slice(1)].map(c => c.text);
    return t[0].slice(1).map(({ text: model }, i) => {
      const rate = (j: number) => {
        const s = t[j][i + 1].text;
        if (t[j].length !== 6 || !/^\d+(?:\.\d+)?%$/.test(s) || parseFloat(s) > 100) throw new Error('Expected a percentage for ' + model);
        return parseFloat(s);
      };
      return { model, setting: modes[i], score: rate(2), metrics: {
        shape: rate(3), cellMean: rate(5), cell25: rate(6), cell50: rate(7), cell75: rate(8),
      } };
    });
  },
};
export default board;
