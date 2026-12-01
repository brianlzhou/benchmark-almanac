// WellnessBench (micro1). After micro1 redirected /benchmark/wellness-bench to /research in November 2026,
// its official benchmark asset JSON on micro1's workers.dev host (the same host serving RealmPathology)
// remains live with all 12 model performance rows: Primary pass (score), 95% CI, Single turn, Dialogue,
// Control pass, and Critical failure, Abandoned, and Missed support rates.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { MICRO1_ALIASES, MICRO1_TERMS } from './realmpathology.ts';

const PAGE = 'https://www.micro1.ai/benchmark/wellness-bench';
const FEED = 'https://static-website.sahil-773.workers.dev/benchmarks/wellnessbench/ext/wellnessbench-data.json?v=1';

interface PerfRow {
  m: string;
  pass_: number;
  st: number;
  dlg: number;
  ctrl: number;
  crit: number;
  aband: number;
  miss: number;
  ci?: [number, number];
}

const board: Leaderboard = {
  benchmark: 'wellnessbench-micro1',
  parts: {
    singleTurn: { name: 'Single turn', group: 'Task type' },
    dialogue: { name: 'Dialogue', group: 'Task type' },
    control: { name: 'Control', group: 'Split' },
  },
  url: PAGE,
  feed: FEED,
  terms: MICRO1_TERMS,
  stats: {
    critical: { name: 'Critical failure rate', unit: '%', better: 'lower' },
    abandoned: { name: 'Abandoned rate', unit: '%', better: 'lower' },
    missedSupport: { name: 'Missed support rate', unit: '%', better: 'lower' },
  },
  aliases: MICRO1_ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const payload = await fetchJson<{ wb?: { perf?: PerfRow[] } }>(FEED);
    const perf = payload.wb?.perf ?? [];
    if (perf.length < 12) throw new Error(`WellnessBench JSON incomplete (${perf.length} rows)`);
    return perf.map((r): LeaderboardRow => {
      if (!r.m || !Number.isFinite(r.pass_)) throw new Error(`Invalid WellnessBench row for ${r.m}`);
      const low = Array.isArray(r.ci) && Number.isFinite(r.ci[0]) ? Math.round(r.ci[0] * 10000) / 100 : undefined;
      const high = Array.isArray(r.ci) && Number.isFinite(r.ci[1]) ? Math.round(r.ci[1] * 10000) / 100 : undefined;
      return {
        model: r.m.trim(),
        score: r.pass_,
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        metrics: {
          singleTurn: r.st,
          dialogue: r.dlg,
          control: r.ctrl,
          critical: r.crit,
          abandoned: r.aband,
          missedSupport: r.miss,
        },
      };
    });
  },
};

export default board;
