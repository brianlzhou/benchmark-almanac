import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://musebench.github.io/';

export default {
  benchmark: 'musebench-2026',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official MuseBench project leaderboard (arXiv:2606.30026).',
  headline: 'Overall accuracy (ACC, %) on MuseBench multimodal audio-visual creative understanding from the official leaderboard, with CAA, EM, and four domain accuracies in stats/parts.',
  parts: {
    cinema: 'Cinema',
    sva: 'SVA',
    spa: 'SPA',
    game: 'Game',
  },
  stats: {
    caa: { name: 'CAA', unit: '%', better: 'higher' },
    em: { name: 'Exact Match (EM)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 15 && /^Model$/i.test(g[0]?.[0] ?? '') && /^ACC$/i.test(g[0]?.[1] ?? '') && /^CAA$/i.test(g[0]?.[2] ?? ''),
    );
    if (!t) throw new Error('musebench-2026: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 8) continue;
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const caa = firstNum(r[2]); if (caa !== undefined) metrics.caa = caa;
      const em = firstNum(r[3]); if (em !== undefined) metrics.em = em;
      const cin = firstNum(r[4]); if (cin !== undefined) metrics.cinema = cin;
      const sva = firstNum(r[5]); if (sva !== undefined) metrics.sva = sva;
      const spa = firstNum(r[6]); if (spa !== undefined) metrics.spa = spa;
      const game = firstNum(r[7]); if (game !== undefined) metrics.game = game;
      rows.push({ model, score: acc, metrics });
    }
    if (rows.length < 15) throw new Error(`musebench-2026: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
