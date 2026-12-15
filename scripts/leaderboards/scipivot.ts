import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/AutoResearch-Factory/SciPIvot';
const FEED = 'https://raw.githubusercontent.com/AutoResearch-Factory/SciPIvot/main/README.md';

export default {
  benchmark: 'scipivot',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official SciPIvot repository README (arXiv:2610.21082).',
  headline: 'Medium-effort Project accuracy (%) across 248 scientific pivot cases from the official SciPIvot README, with Options-only and Best project accuracy in stats.',
  stats: {
    optionsOnly: { name: 'Options only accuracy', unit: '%', better: 'higher' },
    bestProject: { name: 'Best project accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 5 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Project$/i.test(cleanCell(g[0]?.[1] ?? '')) && /Options only/i.test(cleanCell(g[0]?.[2] ?? '')),
    );
    if (!t) throw new Error('scipivot: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const proj = firstNum(r[1]);
      if (proj === undefined) continue;
      const metrics: Record<string, number> = {};
      const opt = firstNum(r[2]); if (opt !== undefined) metrics.optionsOnly = opt;
      const best = firstNum(r[3]); if (best !== undefined) metrics.bestProject = best;
      rows.push({ model, score: proj, metrics });
    }
    if (rows.length !== 5) throw new Error(`scipivot: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
