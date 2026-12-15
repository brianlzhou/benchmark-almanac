import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/PremiLab-Math/PhysElite';
const FEED = 'https://raw.githubusercontent.com/PremiLab-Math/PhysElite/main/README.md';

const PARTS: [string, string, number][] = [
  ['mechanics', 'Mechanics', 4],
  ['electromagnetism', 'Electromagnetism', 5],
  ['modernPhysics', 'Modern Physics', 6],
  ['thermodynamics', 'Thermodynamics', 7],
  ['optics', 'Optics', 8],
];

export default {
  benchmark: 'physelite',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official PhysElite repository README (arXiv:2608.25097).',
  headline: 'Final-answer accuracy (%) across olympiad-level physics problems from the official PhysElite README, with step-level derivation Process quality in stats and five physics domains in parts.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  stats: {
    process: { name: 'Step-level derivation quality (Process)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 15 && /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /Answer/i.test(cleanCell(g[0]?.[2] ?? '')) && /Process/i.test(cleanCell(g[0]?.[3] ?? '')),
    );
    if (!t) throw new Error('physelite: Leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[1] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[2]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const proc = firstNum(r[3]); if (proc !== undefined) metrics.process = proc;
      for (const [k, , col] of PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    if (rows.length < 15) throw new Error(`physelite: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
