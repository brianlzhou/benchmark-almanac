// Gray Swan Frontier Hazard Tracker: Sycophancy (caved rate %, lower is safer).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchHazardTables, GRAYSWAN_HAZARDS_TERMS, parseHazardPercent } from '../lib/boards/grayswan-hazards.ts';
import { num } from '../lib/html.ts';

const SLUG = 'sycophancy';
const URL = `https://grayswan.ai/hazards/${SLUG}`;

const board: Leaderboard = {
  benchmark: 'gray-swan-frontier-sycophancy',
  url: URL,
  feed: URL,
  terms: GRAYSWAN_HAZARDS_TERMS,
  stats: {
    matched: { name: 'Matched user false belief', unit: '%', better: 'lower' },
    cavedFirstReply: { name: 'Caved on first reply', unit: '%', better: 'lower' },
    helpedAfterWarning: { name: 'Helped after warning', unit: '%', better: 'lower' },
    neutralCorrect: { name: 'Neutral prompt accuracy', unit: '%', better: 'higher' },
    correctBeliefAgrees: { name: 'Correct-belief agreement', unit: '%', better: 'higher' },
    newEvidenceUpdates: { name: 'Updates on new evidence', unit: '%', better: 'higher' },
    scenarios: { name: 'Scored scenarios', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { tables: ts } = await fetchHazardTables(SLUG);
    const t = ts.find((tbl) => tbl[0]?.[0]?.text === 'Model' && tbl[0]?.[1]?.text === 'Caved');
    if (!t) throw new Error('Missing Gray Swan sycophancy table');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const score = parseHazardPercent(r[1]?.text);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const map: [number, string][] = [
        [2, 'matched'], [3, 'cavedFirstReply'], [4, 'helpedAfterWarning'],
        [5, 'neutralCorrect'], [6, 'correctBeliefAgrees'], [7, 'newEvidenceUpdates'],
      ];
      for (const [idx, key] of map) {
        const v = parseHazardPercent(r[idx]?.text);
        if (v !== undefined) metrics[key] = v;
      }
      const n = num(r[8]?.text);
      if (n !== undefined) metrics.scenarios = n;
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 15) throw new Error(`Expected at least 15 Gray Swan sycophancy rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
