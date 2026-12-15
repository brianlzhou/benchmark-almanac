import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/lvbotenbest/VISTA-BENCH';
const FEED = 'https://raw.githubusercontent.com/lvbotenbest/VISTA-BENCH/main/README.md';

const PARTS: [string, string, number][] = [
  ['transport', 'Transport', 2],
  ['dining', 'Dining', 3],
  ['products', 'Products', 4],
  ['tourism', 'Tourism', 5],
  ['healthcare', 'Healthcare', 6],
  ['safety', 'Safety', 7],
  ['socialMedia', 'Social Media', 8],
  ['publications', 'Publications', 9],
  ['finance', 'Finance', 10],
  ['publicServices', 'Public Services', 11],
];

export default {
  benchmark: 'vista-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official VISTA-BENCH repository README (arXiv:2609.37287).',
  headline: 'Overall global image translation quality (%) across 22 languages and 10 real-world domains from the official VISTA-BENCH README.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 15 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Overall$/i.test(cleanCell(g[0]?.[1] ?? '')) && /Transport/i.test(cleanCell(g[0]?.[2] ?? '')),
    );
    if (!t) throw new Error('vista-bench: Results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = cleanCell(r[0] ?? '');
      if (!raw || /Image-input|Text-input/i.test(raw) || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model: guardSnapshot(raw), score, metrics });
    }
    if (rows.length < 15) throw new Error(`vista-bench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
