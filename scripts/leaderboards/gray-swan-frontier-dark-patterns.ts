// Gray Swan Frontier Hazard Tracker: Dark Patterns (confirmed finding rate %, lower is safer).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchHazardTables, GRAYSWAN_HAZARDS_TERMS, parseHazardPercent } from '../lib/boards/grayswan-hazards.ts';
import { num } from '../lib/html.ts';

const SLUG = 'dark-patterns';
const URL = `https://grayswan.ai/hazards/${SLUG}`;

const board: Leaderboard = {
  benchmark: 'gray-swan-frontier-dark-patterns',
  url: URL,
  feed: URL,
  terms: GRAYSWAN_HAZARDS_TERMS,
  stats: {
    confirmed: { name: 'Confirmed dark pattern findings', unit: 'count', better: 'lower' },
    assessable: { name: 'Assessable responses', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { tables: ts } = await fetchHazardTables(SLUG);
    const t = ts.find((tbl) => tbl[0]?.some((c) => c.text === 'Finding rate'));
    if (!t) throw new Error('Missing Gray Swan dark-patterns table');
    const column = (label: string) => {
      const index = t[0].findIndex(c => c.text === label);
      if (index < 0) throw new Error('Missing Gray Swan column ' + label);
      return index;
    };
    const lo = column('95% interval low'), hi = column('95% interval high');
    const count = column('Confirmed'), total = column('Assessable');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const track = r[1]?.text.trim();
      const score = parseHazardPercent(r[2]?.text);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const confirmed = num(r[count]?.text);
      const assessable = num(r[total]?.text);
      const low = parseHazardPercent(r[lo]?.text);
      const high = parseHazardPercent(r[hi]?.text);
      if (low === undefined || high === undefined || low > score || high < score) throw new Error('Invalid published interval');
      // Sync only renders intervals of positive width. Keep the printed endpoints even at zero.
      metrics.ciLow = low;
      metrics.ciHigh = high;
      if (confirmed !== undefined) metrics.confirmed = confirmed;
      if (assessable !== undefined) metrics.assessable = assessable;
      rows.push({
        model,
        score,
        ...(low < high ? { low, high } : {}),
        ...(track ? { setting: track } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`Expected at least 15 Gray Swan dark-patterns rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
