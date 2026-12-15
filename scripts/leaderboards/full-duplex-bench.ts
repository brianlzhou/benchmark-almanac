// Full-Duplex-Bench evaluates spoken dialogue models on pause handling, backchanneling, smooth turn-taking, and user interruption.
// Reads Table 4 from the arXiv HTML paper, using User Interruption GPT-4o score (0 to 5, higher is better) as headline and turn-taking metrics in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2503.04721';

const board: Leaderboard = {
  benchmark: 'full-duplex-bench',
  url: 'https://arxiv.org/abs/2503.04721',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'User Interruption GPT-4o quality score (0 to 5, higher is better) from Table 4, with takeover rates, backchannel frequency, JSD, and latency across all four dimensions in stats.',
  stats: {
    pauseSyntheticTor: { name: 'Pause Handling Synthetic TOR', unit: 'score', better: 'lower' },
    pauseCandorTor: { name: 'Pause Handling Candor TOR', unit: 'score', better: 'lower' },
    backchannelTor: { name: 'Backchannel ICC TOR', unit: 'score', better: 'lower' },
    backchannelFreq: { name: 'Backchannel Frequency', unit: 'score', better: 'higher' },
    backchannelJsd: { name: 'Backchannel JSD', unit: 'score', better: 'lower' },
    smoothTurnTor: { name: 'Smooth Turn-Taking TOR', unit: 'score', better: 'higher' },
    smoothTurnLatency: { name: 'Smooth Turn-Taking Latency (s)', unit: 'score', better: 'lower' },
    interruptionTor: { name: 'User Interruption TOR', unit: 'score', better: 'higher' },
    interruptionLatency: { name: 'User Interruption Latency (s)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Dimension' && t[0]?.includes('Pause Handling') && t[0]?.includes('User Interruption'),
    );
    if (!table) throw new Error('Full-Duplex-Bench Table 4 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(3)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[9]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const map: [string, number][] = [
        ['pauseSyntheticTor', 1],
        ['pauseCandorTor', 2],
        ['backchannelTor', 3],
        ['backchannelFreq', 4],
        ['backchannelJsd', 5],
        ['smoothTurnTor', 6],
        ['smoothTurnLatency', 7],
        ['interruptionTor', 8],
        ['interruptionLatency', 10],
      ];
      for (const [k, idx] of map) {
        const v = num(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    return checked(rows, 4);
  },
};

export default board;
