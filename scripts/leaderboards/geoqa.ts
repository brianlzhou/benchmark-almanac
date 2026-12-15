// The benchmark authors evaluate their NGS-Auxiliary checkpoint on the corrected GeoQA test set.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { scoredTable, value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://raw.githubusercontent.com/chen-judge/GeoQA/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'geoqa',
  url: 'https://github.com/chen-judge/GeoQA#evaluation',
  feed,
  terms: 'The authors publish their test result in the public GeoQA README without a separate score license.',
  headline: 'Accuracy on the corrected GeoQA test set, in percent.',
  parts: { angle: 'Angle', length: 'Length', other: 'Other' },
  async fetch() {
    const source = await fetchText(feed);
    if (!source.includes('data/GeoQA3/test.pk')) throw new Error('GeoQA test file changed');
    const data = scoredTable(markdownTables(source), 'Method|Acc|Angle|Length|Other');
    return checkedRows(data.map(([model, acc, angle, length, other]) => ({
      model, score: value(acc, 100),
      metrics: { angle: value(angle, 100), length: value(length, 100), other: value(other, 100) },
    })), 1, 'GeoQA');
  },
};
export default board;
