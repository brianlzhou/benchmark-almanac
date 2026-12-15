import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://aidaslab.github.io/MMPB/';

export default {
  benchmark: 'mmpb',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the MMPB project page (arXiv:2509.22820).',
  headline: 'Plain unweighted mean personalization accuracy (%) across Text Turn 0, Text Turn 10, Image Turn 0, and Image Turn 10 settings from the project page.',
  parts: {
    textTurn0: 'Text Turn 0',
    textTurn10: 'Text Turn 10',
    imageTurn0: 'Image Turn 0',
    imageTurn10: 'Image Turn 10',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find(
      (g) => /model/i.test(cleanCell(g[0]?.[0] ?? '')) && /turn 0/i.test((g[1] ?? []).join(' ')) && /turn 10/i.test((g[1] ?? []).join(' ')),
    );
    if (!t) throw new Error('mmpb: leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 5) continue;
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const t0 = firstNum(r[1]);
      const t10 = firstNum(r[2]);
      const i0 = firstNum(r[3]);
      const i10 = firstNum(r[4]);
      if (t0 === undefined || t10 === undefined || i0 === undefined || i10 === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((t0 + t10 + i0 + i10) / 4, 2),
        metrics: {
          textTurn0: round(t0, 1),
          textTurn10: round(t10, 1),
          imageTurn0: round(i0, 1),
          imageTurn10: round(i10, 1),
        },
      });
    }
    if (rows.length < 12) throw new Error(`mmpb: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
