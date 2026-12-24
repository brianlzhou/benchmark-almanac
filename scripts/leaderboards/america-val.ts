import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { americaRows, americaParts, americaStats, americaReport } from '../lib/boards/america-val.ts';

const feed = 'https://huggingface.co/datasets/micro1-inc/AmericaVal/raw/main/leaderboard.csv';

const board: Leaderboard = {
  benchmark: 'america-val',
  url: americaReport,
  feed,
  terms: 'micro1 releases the results CSV under CC BY 4.0. Its public report supplies the breakdowns.',
  parts: americaParts,
  stats: americaStats,
  // The report dates the batch to December 5–6, without dating individual runs.
  // The reader checks the complete published roster in both sources.
  async fetch() {
    const [csv, report] = await Promise.all([fetchText(feed), fetchText(americaReport)]);
    return americaRows(csv, report);
  },
};

export default board;
