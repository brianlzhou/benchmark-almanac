import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/zhaoyang02/S1Arena-MM';
const FEED = 'https://raw.githubusercontent.com/zhaoyang02/S1Arena-MM/main/README.md';

export default {
  benchmark: 's1arena-mm',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official S1Arena-MM repository README (arXiv:2611.29773).',
  headline: 'Overall static multimodal accuracy (%) across 33 models from the S1Arena-MM leaderboard, with video, long video, benchmarks, GameWorld, BALROG, VS-Bench, GameWorld realtime, Brier score, and latency in stats.',
  parts: {
    video: 'Video',
    longVideo: 'Long video',
    benchmarks: 'Benchmarks',
    gameWorld: 'GameWorld',
    balrog: 'BALROG',
    vsBench: 'VS-Bench',
    gameWorldRealtime: 'GameWorld realtime',
  },
  stats: {
    brier: { name: 'Brier score', unit: 'brier', better: 'lower' },
    latencyMs: { name: 'Latency', unit: 'ms', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 25 && /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Static$/i.test(cleanCell(g[0]?.[3] ?? '')) && /GameWorld/i.test(cleanCell(g[0]?.[9] ?? '')),
    );
    if (!t) throw new Error('s1arena-mm: main leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[1] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[3]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const brier = firstNum(r[4]); if (brier !== undefined) metrics.brier = brier;
      const vid = firstNum(r[5]); if (vid !== undefined) metrics.video = vid;
      const lvid = firstNum(r[6]); if (lvid !== undefined) metrics.longVideo = lvid;
      const bm = firstNum(r[7]); if (bm !== undefined) metrics.benchmarks = bm;
      const gw = firstNum(r[9]); if (gw !== undefined) metrics.gameWorld = gw;
      const bal = firstNum(r[10]); if (bal !== undefined) metrics.balrog = bal;
      const vs = firstNum(r[11]); if (vs !== undefined) metrics.vsBench = vs;
      const gwr = firstNum(r[12]); if (gwr !== undefined) metrics.gameWorldRealtime = gwr;
      const lat = firstNum(r[13]); if (lat !== undefined) metrics.latencyMs = lat;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 30) throw new Error(`s1arena-mm: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
