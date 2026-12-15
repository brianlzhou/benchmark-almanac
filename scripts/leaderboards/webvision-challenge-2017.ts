// ETH Zurich lists five Top-5 classification submissions per team as fractions.
// Keep the best run for the headline and retain each submission in the same unit.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { parseHtmlTables } from '../lib/boards/np-r2-tables.ts';

const page = 'https://data.vision.ee.ethz.ch/cvl/webvision/2017/challenge_results.html';
const runs = ['Run1', 'Run2', 'Run3', 'Run4', 'Run5'];

function pct(s: string) {
  if (!/^(0\.\d{2,4}|1\.0{2,4})$/.test(s)) throw new Error('WebVision: invalid accuracy ' + s);
  return Math.round(Number(s) * 10000) / 100;
}

const board: Leaderboard = {
  benchmark: 'webvision-challenge-2017',
  url: page, feed: page, static: 'paper',
  terms: 'ETH Zurich CVL publishes the WebVision 2017 challenge results on the public competition page.',
  headline: 'Best Top-5 classification accuracy across each team’s five submitted runs.',
  parts: { vocTransfer: { name: 'Pascal VOC transfer mAP', unit: '%', better: 'higher' } },
  stats: Object.fromEntries(runs.map((name, i) => [name.toLowerCase(), {
    name: 'Run ' + (i + 1) + ' Top-5 accuracy', unit: '%', better: 'higher' as const,
  }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = parseHtmlTables(await fetchText(page));
    const main = tables.find(t => t[0].join('|') === ['Rank', 'Team name', ...runs].join('|'));
    const voc = tables.find(t => t[0].join('|') === 'Rank|Team name|mAP');
    if (main?.length !== 9 || voc?.length !== 2) throw new Error('WebVision: unexpected 2017 results table');
    const rows = new Map<string, LeaderboardRow>();
    for (const [rank, model, ...submissions] of main.slice(1)) {
      if (!model || Number(rank) !== rows.size + 1 || rows.has(model) || submissions.length !== runs.length) {
        throw new Error('WebVision: incomplete or duplicate team');
      }
      const values = submissions.map(pct);
      const score = Math.max(...values);
      const metrics = Object.fromEntries(runs.map((r, i) => [r.toLowerCase(), values[i]]));
      if (model === voc[1][1]) metrics.vocTransfer = pct(voc[1][2]);
      rows.set(model, { model, submitter: model, score, date: '2017-07-21', metrics });
    }
    if (!rows.has(voc[1][1])) throw new Error('WebVision: unknown VOC team');
    return [...rows.values()];
  },
};
export default board;
