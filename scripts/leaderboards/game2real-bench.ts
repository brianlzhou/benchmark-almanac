import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/QingAnLiu/Game2Real-Bench';
const FEED = 'https://raw.githubusercontent.com/QingAnLiu/Game2Real-Bench/main/README.md';

export default {
  benchmark: 'game2real-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official Game2Real-Bench repository README (arXiv:2610.18834).',
  headline: 'Overall accuracy (%) across 25 vision-language models on Game2Real-Bench from the official repository README, with Toy Game and Real World accuracies in parts.',
  parts: {
    toyGame: 'Toy Game',
    realWorld: 'Real World',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 20 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Toy Game/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Overall$/i.test(cleanCell(g[0]?.[3] ?? '')),
    );
    if (!t) throw new Error('game2real-bench: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[3]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const tg = firstNum(r[1]); if (tg !== undefined) metrics.toyGame = tg;
      const rw = firstNum(r[2]); if (rw !== undefined) metrics.realWorld = rw;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 20) throw new Error(`game2real-bench: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
