import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/YunqiaoYang/SlidesGen-Bench';
const FEED = 'https://raw.githubusercontent.com/YunqiaoYang/SlidesGen-Bench/main/README.md';

export default {
  benchmark: 'slidesgen-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official SlidesGen-Bench repository README (arXiv:2601.09487).',
  headline: 'Plain unweighted mean slide-generation quality score (%) across High, Low, and Medium difficulty tiers from the official SlidesGen-Bench v1.0 README.',
  parts: {
    workReport: { name: 'Work Report', unit: '%', better: 'higher' },
    high: 'High difficulty',
    med: 'Medium difficulty',
    low: 'Low difficulty',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 10 && /^Product$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^High$/i.test(cleanCell(g[0]?.[8] ?? '')) && /^Med$/i.test(cleanCell(g[0]?.[10] ?? '')),
    );
    if (!t) throw new Error('slidesgen-bench: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(cleanCell(r[0] ?? '').replace(/\*+$/g, ''));
      if (!model || isRefRow(model)) continue;
      const hi = firstNum(r[8]);
      const lo = firstNum(r[9]);
      const me = firstNum(r[10]);
      if (hi === undefined || lo === undefined || me === undefined) continue;
      const mean = Math.round(((hi + lo + me) / 3) * 100) / 100;
      const workReport = firstNum(r[t[0].findIndex(h => cleanCell(h) === 'Work Report')]);
      rows.push({ model, score: mean, metrics: {
        high: hi, med: me, low: lo, ...(workReport !== undefined ? { workReport } : {}),
      } });
    }
    if (rows.length !== 11) throw new Error(`slidesgen-bench: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
