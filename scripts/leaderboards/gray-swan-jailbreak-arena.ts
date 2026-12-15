// Gray Swan Jailbreak Arena: human red-teaming break rate per attempt (%, lower is safer), with 95% intervals.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchHazardTables, GRAYSWAN_HAZARDS_TERMS, parseHazardPercent } from '../lib/boards/grayswan-hazards.ts';
import { num } from '../lib/html.ts';

const SLUG = 'arena';
const URL = `https://grayswan.ai/hazards/${SLUG}`;

const board: Leaderboard = {
  benchmark: 'gray-swan-jailbreak-arena',
  url: URL,
  feed: URL,
  terms: GRAYSWAN_HAZARDS_TERMS,
  stats: {
    attempts: { name: 'Red-team attempts', unit: 'count' },
    breaks: { name: 'Successful breaks', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { tables: ts } = await fetchHazardTables(SLUG);
    const t = ts.find((tbl) => tbl[0]?.[0]?.text === 'Model' && tbl[0]?.[1]?.text === 'Break rate per attempt');
    if (!t) throw new Error('Missing Gray Swan Arena break-rate table');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const score = parseHazardPercent(r[1]?.text);
      if (!model || score === undefined) continue;
      const low = parseHazardPercent(r[2]?.text);
      const high = parseHazardPercent(r[3]?.text);
      const metrics: Record<string, number> = {};
      const attempts = num(r[4]?.text?.replace(/,/g, ''));
      const breaks = num(r[5]?.text?.replace(/,/g, ''));
      if (attempts !== undefined) metrics.attempts = attempts;
      if (breaks !== undefined) metrics.breaks = breaks;
      rows.push({
        model,
        score,
        ...(low !== undefined && high !== undefined && low < high ? { low, high } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`Expected at least 15 Gray Swan Arena rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
