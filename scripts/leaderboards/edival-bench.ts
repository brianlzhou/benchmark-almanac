import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/TianyuCodings/EdiVal';
const FEED = 'https://raw.githubusercontent.com/TianyuCodings/EdiVal/master/README.md';

export default {
  benchmark: 'edival-bench',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static official leaderboard table in the EdiVal-Bench GitHub repository README (TianyuCodings/EdiVal).',
  headline: 'Composite object-centric multi-turn image editing score on EdiVal-Bench from the official repository README.',
  aliases: {
    'Gemini 2.0 Flash (Feb 2025)': 'gemini-2-0-flash-feb-2025',
    'Nano Banana': 'gemini-2-5-flash-image-preview-nano-banana',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find(
      (t) => /Creator/i.test(t[0]?.[1] ?? '') && /Model/i.test(t[0]?.[2] ?? '') && /Score/i.test(t[0]?.[4] ?? ''),
    );
    if (!tbl) throw new Error('edival-bench: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[2] ?? '').trim();
      const score = num(r[4]);
      const rel = (r[5] ?? '').trim();
      if (!raw || score === undefined) continue;
      const model = /^Gemini 2\.0 Flash$/i.test(raw) && /Feb 2025/i.test(rel) ? 'Gemini 2.0 Flash (Feb 2025)' : raw;
      rows.push({ model, score });
    }
    if (rows.length < 10) throw new Error(`edival-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
