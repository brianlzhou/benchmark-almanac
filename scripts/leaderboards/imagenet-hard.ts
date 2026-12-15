// The unqualified ImageNet-Hard Performance Report lists the two CLIP resolutions separately.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { scoredTable, value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://raw.githubusercontent.com/taesiri/ZoomIsAllYouNeed/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'imagenet-hard',
  url: 'https://github.com/taesiri/ZoomIsAllYouNeed#performance-report',
  feed,
  terms: 'The authors publish accuracy figures in the public project README without a separate score license.',
  headline: 'The ImageNet-Hard performance report gives classification accuracy in percent.',
  async fetch() {
    const source = await fetchText(feed);
    const section = source.split(/^## ImageNet-Hard\s*$/m)[1]?.split(/^## /m)[0];
    const report = section?.split(/^### Performance Report\s*$/m)[1]?.split(/^### /m)[0];
    if (!report || /ImageNet-Hard-4K/i.test(report)) throw new Error('ImageNet-Hard edition changed');
    const data = scoredTable(markdownTables(report), 'Model|Accuracy');
    return checkedRows(data.map(([name, accuracy]) => {
      const resolution = name.match(/^(.+)@(\d+px)$/);
      return { model: resolution?.[1] ?? name, setting: resolution?.[2], score: value(accuracy, 100) };
    }), 12, 'ImageNet-Hard');
  },
};
export default board;
