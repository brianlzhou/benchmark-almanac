import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/VisionXLab/GRADE';
const FEED = 'https://raw.githubusercontent.com/VisionXLab/GRADE/main/README.md';

export default {
  benchmark: 'grade-image-editing',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static official leaderboard table in the VisionXLab GRADE GitHub repository README.',
  headline: 'Overall editing accuracy score on GRADE from the official repository leaderboard, with Reasoning, Consistency, and Readability in parts.',
  aliases: {
    'Nano Banana': 'gemini-2-5-flash-image-preview-nano-banana',
    'Nano Banana Pro': 'gemini-3-pro-image-preview-nano-banana-pro',
  },
  parts: {
    reasoning: 'Reasoning',
    consistency: 'Consistency',
    readability: 'Readability',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find(
      (t) => /Reasoning/i.test(t[0]?.[1] ?? '') && /Accuracy/i.test(t[0]?.[4] ?? ''),
    );
    if (!tbl) throw new Error('grade-image-editing: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const acc = num(r[4]);
      if (!raw || acc === undefined || /^(?:Closed|Open) Source Models$/i.test(raw)) continue;
      const metrics: Record<string, number> = {};
      const c1 = num(r[1]); if (c1 !== undefined) metrics.reasoning = c1;
      const c2 = num(r[2]); if (c2 !== undefined) metrics.consistency = c2;
      const c3 = num(r[3]); if (c3 !== undefined) metrics.readability = c3;
      rows.push({ model: guardUndated(raw), score: acc, metrics });
    }
    if (rows.length < 15) throw new Error(`grade-image-editing: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
