import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/Oliiveralien/VideoMemBench';
const FEED = 'https://raw.githubusercontent.com/Oliiveralien/VideoMemBench/main/README.md';

export default {
  benchmark: 'videomembench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official VideoMemBench repository README (arXiv:2610.40131).',
  headline: 'Overall multi-turn video memory accuracy (%) across all 25 models from the official VideoMemBench README, with TurnAcc, EpiDepAcc, and AnsDepAcc in parts.',
  parts: {
    turnAcc: 'TurnAcc',
    epiDepAcc: 'EpiDepAcc',
    ansDepAcc: 'AnsDepAcc',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables
      .filter((g) => /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /Overall/i.test(cleanCell(g[0]?.[5] ?? '')))
      .sort((a, b) => b.length - a.length)[0];
    if (!t || t.length < 20) throw new Error('videomembench: full 25-model results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[1] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[5]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const ta = firstNum(r[2]); if (ta !== undefined) metrics.turnAcc = ta;
      const ed = firstNum(r[3]); if (ed !== undefined) metrics.epiDepAcc = ed;
      const ad = firstNum(r[4]); if (ad !== undefined) metrics.ansDepAcc = ad;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 20) throw new Error(`videomembench: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
