import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://roverbench.github.io/';

export default {
  benchmark: 'rover-omnimodal',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official ROVER project leaderboard (arXiv:2511.01163).',
  headline: 'ROVER-IG (Image Generation) average reasoning score (0 to 100 scale, higher is better) from the official ROVER leaderboard, with Nature Science, Culture & Art, Common Sense, and Logic in parts and ROVER-TG Average in stats.',
  parts: {
    natureScience: 'Nature Science (IG)',
    cultureArt: 'Culture and Art (IG)',
    commonSense: 'Common Sense (IG)',
    logic: 'Logic (IG)',
  },
  stats: {
    tgWorldModel: { name: 'World Model (TG)', unit: 'score', better: 'higher' },
    tgLogicMath: { name: 'Logic & Math (TG)', unit: 'score', better: 'higher' },
    tgVisualPerception: { name: 'Visual Perception (TG)', unit: 'score', better: 'higher' },
    roverTgAvg: { name: 'ROVER-TG Average', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 12 && /^Model$/i.test(g[0]?.[0] ?? '') && /ROVER-IG/i.test(g[0]?.[3] ?? '') && /ROVER-TG/i.test(g[0]?.[4] ?? ''),
    );
    if (!t) throw new Error('rover-omnimodal: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 8) continue;
      const raw = cleanCell(r[0] ?? '')
        .replace(/\s+(?:EDIT|Open Source|Proprietary|Unified|Closed Source)\s*$/i, '')
        .trim();
      if (!raw || isRefRow(raw)) continue;
      const igAvg = firstNum(r[7]);
      if (igAvg === undefined) continue;
      const metrics: Record<string, number> = {};
      const ns = firstNum(r[3]); if (ns !== undefined) metrics.natureScience = ns;
      const ca = firstNum(r[4]); if (ca !== undefined) metrics.cultureArt = ca;
      const cs = firstNum(r[5]); if (cs !== undefined) metrics.commonSense = cs;
      const lo = firstNum(r[6]); if (lo !== undefined) metrics.logic = lo;
      const tgAvg = firstNum(r[11]); if (tgAvg !== undefined) metrics.roverTgAvg = tgAvg;
      ['tgWorldModel', 'tgLogicMath', 'tgVisualPerception'].forEach((key, i) => {
        const value = firstNum(r[8 + i]);
        if (value !== undefined) metrics[key] = value;
      });
      rows.push({ model: guardSnapshot(raw), score: igAvg, metrics });
    }
    if (rows.length < 12) throw new Error(`rover-omnimodal: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
