import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://culturalmoment-benchmark.github.io';

export default {
  benchmark: 'cultural-moment-benchmark',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper evaluation table published on the official Cultural Moment Benchmark project website (culturalmoment-benchmark.github.io).',
  headline: 'Overall temporal localization mIoU (%) across five Southeast Asian cultural categories from the official project website.',
  parts: {
    celebration: 'Celebration',
    dance: 'Dance',
    game: 'Game',
    music: 'Music',
    wedding: 'Wedding',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = parseHtmlTables(html).find(
      (t) => /Celebration/i.test(t[0]?.[1] ?? '') && /Overall mIoU/i.test(t[0]?.[6] ?? ''),
    );
    if (!tbl) throw new Error('cultural-moment-benchmark: table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[6]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const c1 = num(r[1]); if (c1 !== undefined) metrics.celebration = c1;
      const c2 = num(r[2]); if (c2 !== undefined) metrics.dance = c2;
      const c3 = num(r[3]); if (c3 !== undefined) metrics.game = c3;
      const c4 = num(r[4]); if (c4 !== undefined) metrics.music = c4;
      const c5 = num(r[5]); if (c5 !== undefined) metrics.wedding = c5;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 3) throw new Error(`cultural-moment-benchmark: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
