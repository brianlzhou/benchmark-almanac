// DiligenceBench (Paper Instruments): 16-model equity-research agent evaluation across harnesses H1, H2 and H3.
// Reads the structured aria-label score and per-task cost rows embedded in the Next.js flight payload.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { nextFlight } from '../lib/html.ts';

const PAGE = 'https://www.paperinstruments.com/blog/diligence-bench';

const board: Leaderboard = {
  benchmark: 'diligencebench',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (Next.js flight harness scores and cost rows)`,
  terms: 'Public Paper Instruments benchmark report. Benchmark Almanac credits Paper Instruments and links the source.',
  aliases: {
    'Opus 4.8': 'claude-opus-4-8',
    'Sonnet 4.6': 'claude-sonnet-4-6',
    'Haiku 4.5': 'claude-haiku-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const flight = nextFlight(await fetchText(PAGE));
    const costs = new Map<string, number>();
    for (const m of flight.matchAll(/"aria-label"\s*:\s*"([^"]+),\s*(H[123]): rubric score ([\d.]+), mean cost \$([\d.]+) per task/g)) {
      costs.set(`${m[1].trim()}|${m[2]}`, Number(m[4]));
    }
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const m of flight.matchAll(/"aria-label"\s*:\s*"([^"]+): H1 ([\d.]+), H2 ([\d.]+), H3 ([\d.]+), H3 lift/g)) {
      const model = m[1].trim();
      for (const [h, s] of [['H1', m[2]], ['H2', m[3]], ['H3', m[4]]] as const) {
        const key = `${model}|${h}`;
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({
          model,
          harness: h,
          score: Number(s),
          cost: costs.get(key),
        });
      }
    }
    if (!rows.length) throw new Error('DiligenceBench harness rows missing');
    return rows;
  },
};

export default board;
