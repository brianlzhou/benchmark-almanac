import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/CSU-JPG/LabInstruct';
const FEED = 'https://raw.githubusercontent.com/CSU-JPG/LabInstruct/main/README.md';

export default {
  benchmark: 'labinstruct',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official LabInstruct repository README (arXiv:2610.14020).',
  headline: 'Overall GPT-5.6 Sol judge score (%) on LabInstruct scientific lab procedure video generation from the official repository README, with pooled Human rating in stats.',
  stats: {
    humanRating: { name: 'Pooled human rating', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 8 && /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /GPT-5\.6 Sol/i.test(cleanCell(g[0]?.[4] ?? '')) && /^Human$/i.test(cleanCell(g[0]?.[5] ?? '')),
    );
    if (!t) throw new Error('labinstruct: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[1] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[4]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const hum = firstNum(r[5]); if (hum !== undefined) metrics.humanRating = hum;
      rows.push({ model, score, metrics });
    }
    if (rows.length !== 8) throw new Error(`labinstruct: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
