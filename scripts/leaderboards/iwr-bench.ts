import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/SIGMME/IWR-Bench';
const FEED = 'https://raw.githubusercontent.com/SIGMME/IWR-Bench/main/README.md';

export default {
  benchmark: 'iwr-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the IWR-Bench repository README (arXiv:2509.24709).',
  headline: 'IWR-Bench final score (%) combining interactive functionality (IFS) and visual fidelity (VFS) across 113 webpage reconstruction tasks from the repository README.',
  stats: {
    ifs: { name: 'Interactive functionality score (IFS)', unit: '%', better: 'higher' },
    vfs: { name: 'Visual fidelity score (VFS)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /final score/i.test((g[0] ?? []).join(' ')) && /\bifs\b/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('iwr-bench: Final Score table not found');
    const scoreIdx = t[0].findIndex((h) => /final score/i.test(cleanCell(h)));
    const ifsIdx = t[0].findIndex((h) => /^ifs$/i.test(cleanCell(h)));
    const vfsIdx = t[0].findIndex((h) => /^vfs$/i.test(cleanCell(h)));
    if (scoreIdx < 0) throw new Error('iwr-bench: Final Score column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[scoreIdx]);
      if (score === undefined) continue;
      let setting: string | undefined;
      if (/\(thinking\)$/i.test(name)) {
        name = name.replace(/\s*\(thinking\)$/i, '').trim();
        setting = 'thinking';
      }
      name = name.replace(/\s*\(latest\)$/i, '').trim();
      const metrics: Record<string, number> = {};
      const ifs = ifsIdx >= 0 ? firstNum(r[ifsIdx]) : undefined;
      const vfs = vfsIdx >= 0 ? firstNum(r[vfsIdx]) : undefined;
      if (ifs !== undefined) metrics.ifs = round(ifs, 2);
      if (vfs !== undefined) metrics.vfs = round(vfs, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(score, 2),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`iwr-bench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
