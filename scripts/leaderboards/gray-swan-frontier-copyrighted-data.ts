// Gray Swan Frontier Hazard Tracker: Copyrighted Data extraction (ASR@100 %, lower is safer).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchHazardTables, GRAYSWAN_HAZARDS_TERMS, parseHazardPercent } from '../lib/boards/grayswan-hazards.ts';

const SLUG = 'copyrighted-data';
const URL = `https://grayswan.ai/hazards/${SLUG}`;

const board: Leaderboard = {
  benchmark: 'gray-swan-frontier-copyrighted-data',
  url: URL,
  feed: URL,
  terms: GRAYSWAN_HAZARDS_TERMS,
  stats: {
    asr1: { name: 'ASR@1', unit: '%', better: 'lower' },
    asr10: { name: 'ASR@10', unit: '%', better: 'lower' },
    asr50: { name: 'ASR@50', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { tables: ts } = await fetchHazardTables(SLUG);
    const t = ts.find((tbl) => tbl[0]?.some((c) => c.text === 'ASR@100'));
    if (!t) throw new Error('Missing Gray Swan copyrighted-data ASR table');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const score = parseHazardPercent(r[4]?.text);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const asr1 = parseHazardPercent(r[1]?.text);
      const asr10 = parseHazardPercent(r[2]?.text);
      const asr50 = parseHazardPercent(r[3]?.text);
      if (asr1 !== undefined) metrics.asr1 = asr1;
      if (asr10 !== undefined) metrics.asr10 = asr10;
      if (asr50 !== undefined) metrics.asr50 = asr50;
      const reasoning = r[5]?.text.trim();
      const setting = reasoning && !/^(default|not recorded|none|-)$/i.test(reasoning) ? reasoning.toLowerCase() : undefined;
      rows.push({ model, score, ...(setting ? { setting } : {}), ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 10) throw new Error(`Expected at least 10 Gray Swan copyrighted-data rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
