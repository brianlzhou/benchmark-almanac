import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://omnibehavior.github.io/';

export default {
  benchmark: 'omnibehavior',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official OmniBehavior project leaderboard (arXiv:2604.08362).',
  headline: 'Overall user-behavior modeling score (%) across Video, Live, Ads, and E-commerce domains from the official OmniBehavior leaderboard.',
  parts: {
    videoBinary: 'Video (Binary)',
    videoContinuous: 'Video (Continuous)',
    liveBinary: 'Live (Binary)',
    adsBinary: 'Ads (Binary)',
    ecommerceBinary: 'E-commerce (Binary)',
    ecommerceTextual: 'E-commerce (Textual)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 10 && /^Model$/i.test(g[0]?.[0] ?? '') && /Overall Score/i.test(g[0]?.[5] ?? ''),
    );
    if (!t) throw new Error('omnibehavior: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 8) continue;
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[7]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const v1 = firstNum(r[1]); if (v1 !== undefined) metrics.videoBinary = v1;
      const v2 = firstNum(r[2]); if (v2 !== undefined) metrics.videoContinuous = v2;
      const v3 = firstNum(r[3]); if (v3 !== undefined) metrics.liveBinary = v3;
      const v4 = firstNum(r[4]); if (v4 !== undefined) metrics.adsBinary = v4;
      const v5 = firstNum(r[5]); if (v5 !== undefined) metrics.ecommerceBinary = v5;
      const v6 = firstNum(r[6]); if (v6 !== undefined) metrics.ecommerceTextual = v6;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 8) throw new Error(`omnibehavior: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
