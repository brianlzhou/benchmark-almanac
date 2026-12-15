import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/Tangent0308/OMTG';
const FEED = 'https://raw.githubusercontent.com/Tangent0308/OMTG/main/README.md';

export default {
  benchmark: 'omtg-bench',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper evaluation table in the official Tangent0308 OMTG GitHub repository README.',
  headline: 'Multi-segment temporal grounding tIoU (%) on OMTG from the official repository README, with C-Acc, tF1 at 0.3/0.5/0.7, and EtF1 in stats.',
  aliases: {
    'Seed-1.8': 'seed-1-8',
    'Gemini-3-Pro': 'gemini-3-pro',
    'Qwen3-VL-4B': 'qwen3-vl-4b-instruct',
  },
  stats: {
    cAcc: { name: 'Count accuracy (C-Acc)', unit: '%', better: 'higher' },
    tf1_03: { name: 'tF1@0.3', unit: '%', better: 'higher' },
    tf1_05: { name: 'tF1@0.5', unit: '%', better: 'higher' },
    tf1_07: { name: 'tF1@0.7', unit: '%', better: 'higher' },
    etf1: { name: 'Exact-count tF1 (EtF1)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find((t) => /C-Acc/i.test(t[0]?.[1] ?? '') && /tIoU/i.test(t[0]?.[5] ?? ''));
    if (!tbl) throw new Error('omtg-bench: results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const tiou = num(r[5]);
      if (!raw || tiou === undefined) continue;
      const metrics: Record<string, number> = {};
      const ca = num(r[1]); if (ca !== undefined) metrics.cAcc = ca;
      const f3 = num(r[2]); if (f3 !== undefined) metrics.tf1_03 = f3;
      const f5 = num(r[3]); if (f5 !== undefined) metrics.tf1_05 = f5;
      const f7 = num(r[4]); if (f7 !== undefined) metrics.tf1_07 = f7;
      const ef = num(r[6]); if (ef !== undefined) metrics.etf1 = ef;
      rows.push({ model: guardUndated(raw), score: tiou, metrics });
    }
    if (rows.length < 7) throw new Error(`omtg-bench: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
