// Wild-OmniDocBench tests document parsing on 1,350 photographed pages with real-world capture distortion.
// Reads the Key Results table from the official VirtualLUOUCAS/Wild_OmniDocBench README, using Overall (Wild) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/VirtualLUOUCAS/Wild_OmniDocBench/main/README.md';

const board: Leaderboard = {
  benchmark: 'wild-omnidocbench',
  url: 'https://github.com/VirtualLUOUCAS/Wild_OmniDocBench',
  feed: FEED,
  terms: 'Public results table published by the authors in the VirtualLUOUCAS/Wild_OmniDocBench repository on GitHub.',
  aliases: {
    'Qwen3-VL (235B)': 'qwen3-vl-235b-a22b-instruct',
  },
  stats: {
    originOverall: { name: 'Overall (Origin)', unit: '%', better: 'higher' },
    degradation: { name: 'Degradation', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.includes('Overall (Wild)') && t[0]?.includes('Overall (Origin)'));
    if (!table) throw new Error('Wild-OmniDocBench Key Results table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      const score = num(r[3]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const origin = num(r[2]); if (origin !== undefined) metrics.originOverall = origin;
      const deg = num(r[4]?.replace(/−/g, '-')); if (deg !== undefined) metrics.degradation = deg;
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    return checked(rows, 5);
  },
};

export default board;
