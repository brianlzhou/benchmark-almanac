import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/VisionXLab/Rise-Video';
const FEED = 'https://raw.githubusercontent.com/VisionXLab/Rise-Video/master/README.md';

export default {
  benchmark: 'rise-video',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official Rise-Video repository README (arXiv:2602.05986).',
  headline: 'Overall reasoning-informed video generation accuracy (%) across TI2V models from the official Rise-Video README, with Weighted Score and RA, TC, PR, and VQ dimensions in stats.',
  stats: {
    weightedScore: { name: 'Weighted Score (W.Score)', unit: '%', better: 'higher' },
    ra: { name: 'Reasoning Alignment (RA)', unit: '%', better: 'higher' },
    tc: { name: 'Temporal Consistency (TC)', unit: '%', better: 'higher' },
    pr: { name: 'Physical Realism (PR)', unit: '%', better: 'higher' },
    vq: { name: 'Visual Quality (VQ)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 10 && /^Models$/i.test(cleanCell(g[0]?.[0] ?? '')) && /W\.Score/i.test(cleanCell(g[0]?.[5] ?? '')) && /^Accuracy$/i.test(cleanCell(g[0]?.[6] ?? '')),
    );
    if (!t) throw new Error('rise-video: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[6]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const ra = firstNum(r[1]); if (ra !== undefined) metrics.ra = ra;
      const tc = firstNum(r[2]); if (tc !== undefined) metrics.tc = tc;
      const pr = firstNum(r[3]); if (pr !== undefined) metrics.pr = pr;
      const vq = firstNum(r[4]); if (vq !== undefined) metrics.vq = vq;
      const ws = firstNum(r[5]); if (ws !== undefined) metrics.weightedScore = ws;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 11) throw new Error(`rise-video: expected >=11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
