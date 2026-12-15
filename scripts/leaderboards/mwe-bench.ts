import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/TIMMY-CHAN/MindWatcher';
const FEED = 'https://raw.githubusercontent.com/TIMMY-CHAN/MindWatcher/main/README.md';

const PARTS: [string, string, number][] = [
  ['car', 'Car', 1],
  ['animal', 'Animal', 2],
  ['plant', 'Plant', 3],
  ['person', 'Person', 4],
  ['landmark', 'Landmark', 5],
  ['sport', 'Sport', 6],
];

export default {
  benchmark: 'mwe-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official MindWatcher / MWE-Bench repository README (arXiv:2512.23412).',
  headline: 'Overall average multimodal search-agent accuracy (%) across six visual entity domains on MWE-Bench (ReAct/Agent Mode) from the official MindWatcher README.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 6 && /^Method$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Car$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Avg\.?$/i.test(cleanCell(g[0]?.[7] ?? '')),
    );
    if (!t) throw new Error('mwe-bench: MWE-Bench Results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[7]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    if (rows.length < 6) throw new Error(`mwe-bench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
