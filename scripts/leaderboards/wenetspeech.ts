// The source reports no overall score. The headline is the plain mean of Test_Net and Test_Meeting CER (%), computed by this importer.
// Reads the official WenetSpeech README table, keeping Dev CER in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/wenet-e2e/WenetSpeech/main/README.md';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'wenetspeech',
  url: 'https://github.com/wenet-e2e/WenetSpeech',
  feed: FEED,
  static: 'paper',
  terms: 'Public official results published by the authors in the wenet-e2e/WenetSpeech repository on GitHub.',
  headline: 'The README reports Test_Net and Test_Meeting character error rates separately, so this is the plain mean of the two test splits.',
  parts: {
    testNet: { name: 'Test_Net CER', unit: '%', better: 'lower' },
    testMeeting: { name: 'Test_Meeting CER', unit: '%', better: 'lower' },
  },
  stats: {
    dev: { name: 'Dev CER', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = markdownTables(md).find((tbl) => /Toolkit.*Dev/i.test(tbl[0]?.join(' | ') ?? ''));
    if (!t) throw new Error('WenetSpeech README results table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const dev = num(r[1]);
      const testNet = num(r[2]);
      const testMeeting = num(r[3]);
      if (!model || testNet === undefined || testMeeting === undefined) continue;
      const metrics: Record<string, number> = { testNet, testMeeting };
      if (dev !== undefined) metrics.dev = dev;
      rows.push({
        model,
        score: r2((testNet + testMeeting) / 2),
        metrics,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
