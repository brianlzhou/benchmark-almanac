import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/MINE-USTC/PERMA';
const FEED = 'https://raw.githubusercontent.com/MINE-USTC/PERMA/main/README.md';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'perma',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official PERMA repository README (arXiv:2603.23231).',
  headline: 'Plain unweighted mean MCQ accuracy (%) across all four PERMA settings (Clean/Noise x Single/Multi-Domain) for standalone LLMs from the official PERMA README.',
  parts: {
    cleanSingle: 'Clean, Single-Domain',
    noiseSingle: 'Noise, Single-Domain',
    cleanMulti: 'Clean, Multi-Domain',
    noiseMulti: 'Noise, Multi-Domain',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 10 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Clean,\s*Single-Domain/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('perma: Standalone LLMs table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const v1 = firstNum(r[1]);
      const v2 = firstNum(r[2]);
      const v3 = firstNum(r[3]);
      const v4 = firstNum(r[4]);
      if (v1 === undefined || v2 === undefined || v3 === undefined || v4 === undefined) continue;
      const mean = Math.round(((v1 + v2 + v3 + v4) / 4) * 1000) / 10;
      rows.push({
        model,
        score: mean,
        metrics: {
          cleanSingle: pct(v1),
          noiseSingle: pct(v2),
          cleanMulti: pct(v3),
          noiseMulti: pct(v4),
        },
      });
    }
    if (rows.length !== 10) throw new Error(`perma: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
