import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/liutiedong/shellgame';
const FEED = 'https://raw.githubusercontent.com/liutiedong/shellgame/main/README.md';

export default {
  benchmark: 'vet-bench-shell-game',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official VET-Bench (Shell Game) repository README (arXiv:2603.08436).',
  headline: 'Overall accuracy (%) on VET-Bench video entity tracking (cup and card shell games) from the official repository README.',
  parts: {
    cup: 'Cup shell game',
    card: 'Card shell game',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 12 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Cup$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Card$/i.test(cleanCell(g[0]?.[2] ?? '')) && /^Overall$/i.test(cleanCell(g[0]?.[3] ?? '')),
    );
    if (!t) throw new Error('vet-bench-shell-game: Results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[3]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const cup = firstNum(r[1]); if (cup !== undefined) metrics.cup = cup;
      const card = firstNum(r[2]); if (card !== undefined) metrics.card = card;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 12) throw new Error(`vet-bench-shell-game: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
