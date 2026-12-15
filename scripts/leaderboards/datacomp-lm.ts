// DataComp fixes the model and training budget at each scale. The entries are training data submissions.
// The filtering track ranks them by the Core average. The separate mixing track has no published files.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://www.datacomp.ai/dclm/leaderboard.html';
const feed = 'https://www.datacomp.ai/dclm/data/filter_';
const scales = { small: '400M-1x', medium: '1B-1x', large: '1B-5x', xlarge: '7B-1x', xxlarge: '7B-2x' };
const board: Leaderboard = {
  benchmark: 'datacomp-lm', url, feed: feed + 'small.tsv',
  terms: 'DataComp publishes TSV files for the filtering leaderboard. The site has no robots.txt restriction on these files.',
  headline: 'Core score (%) for each filtering submission at its training scale. The entries name training datasets.',
  stats: {
    extended: { name: 'Extended', unit: '%', better: 'higher' },
    mmlu: { name: 'MMLU', unit: '%', better: 'higher' },
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    for (const [key, setting] of Object.entries(scales)) {
      const body = await fetchText(feed + key + '.tsv');
      const lines = body.trim().split(/\r?\n/).filter((s) => s.trim());
      if (!lines.length) throw new Error('DataComp-LM: missing scale ' + setting);
      for (const line of lines) {
        const [created, submission, core, extended, mmlu, submitter, link] = line.split('\t');
        const date = created.match(/^(\d{2})-(\d{2})-(\d{4})$/);
        if (!date || !submission || ![core, extended, mmlu].every((s) => s && +s >= 0 && +s <= 1)) {
          throw new Error('DataComp-LM: invalid result at ' + setting);
        }
        rows.push({
          model: submission, setting, submitter, link,
          date: [date[3], date[1], date[2]].join('-'),
          score: +core * 100, metrics: { extended: +extended * 100, mmlu: +mmlu * 100 },
        });
      }
    }
    return verifyRows(rows, 27, 'DataComp-LM');
  },
};
export default board;
