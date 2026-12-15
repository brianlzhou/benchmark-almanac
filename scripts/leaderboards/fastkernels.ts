import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://fastkernels.github.io/';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'fastkernels',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official FastKernels project leaderboard (arXiv:2605.23215).',
  headline: 'Kernel correctness rate (%) across GPU kernel generation agents from the official FastKernels leaderboard, with Coverage, Speedup, and composite Score in stats.',
  stats: {
    coverage: { name: 'Coverage', unit: '%', better: 'higher' },
    speedup: { name: 'Mean speedup', unit: 'speedup', better: 'higher' },
    compositeScore: { name: 'Composite score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 8 && /^Agent$/i.test(g[0]?.[0] ?? '') && /^Mode$/i.test(g[0]?.[1] ?? '') && /^Correctness$/i.test(g[0]?.[4] ?? ''),
    );
    if (!t) throw new Error('fastkernels: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 7) continue;
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const setting = cleanCell(r[1] ?? '') || undefined;
      const corr = firstNum(r[4]);
      if (corr === undefined) continue;
      const metrics: Record<string, number> = {};
      const cov = firstNum(r[3]); if (cov !== undefined) metrics.coverage = pct(cov);
      const spd = firstNum(r[5]); if (spd !== undefined) metrics.speedup = spd;
      const sc = firstNum(r[6]); if (sc !== undefined) metrics.compositeScore = sc;
      rows.push({ model, ...(setting ? { setting } : {}), score: pct(corr), metrics });
    }
    if (rows.length < 8) throw new Error(`fastkernels: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
