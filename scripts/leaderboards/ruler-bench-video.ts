import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/hexmSeeU/RULER-Bench';
const FEED = 'https://raw.githubusercontent.com/hexmSeeU/RULER-Bench/main/README.md';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'ruler-bench-video',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official RULER-Bench repository README (arXiv:2512.02622).',
  headline: 'Overall average rule-based video generation score (%) across all six rule categories from the official RULER-Bench README, with Win Rate in stats.',
  stats: {
    winRate: { name: 'Win Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 25 && /Rule Categories/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Metric$/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('ruler-bench-video: Evaluation Result table not found');
    const hdr = t[0];
    const avgRows = t.filter((r) => /^Avg$/i.test(cleanCell(r[1] ?? '')));
    const overallAvg = avgRows[avgRows.length - 1];
    const winRow = t.find((r) => /Win Rate/i.test(cleanCell(r[0] ?? '')));
    if (!overallAvg) throw new Error('ruler-bench-video: overall Avg row not found');
    const rows: LeaderboardRow[] = [];
    for (let c = 2; c < hdr.length; c++) {
      const model = guardSnapshot(hdr[c] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(overallAvg[c]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const wr = firstNum(winRow?.[c]); if (wr !== undefined) metrics.winRate = pct(wr);
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 8) throw new Error(`ruler-bench-video: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
