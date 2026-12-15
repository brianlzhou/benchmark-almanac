import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/X-PLUG/SocialBench';
const FEED = 'https://raw.githubusercontent.com/X-PLUG/SocialBench/main/README.md';

export default {
  benchmark: 'socialbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the SocialBench repository README (arXiv:2403.13679).',
  headline: 'SocialBench average role-playing sociality score (0 to 100, higher is better) across open-source and closed-source models from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbls = parseMdTables(md).filter(
      (g) => /sa style/i.test((g[0] ?? []).join(' ')) && /\bavg\b/i.test((g[0] ?? []).join(' ')),
    );
    if (tbls.length === 0) throw new Error('socialbench: results tables not found');

    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const t of tbls) {
      const avgIdx = t[0].findIndex((h) => /^avg$/i.test(cleanCell(h)));
      if (avgIdx < 0) continue;
      for (const r of t.slice(1)) {
        const name = cleanCell(r[0] ?? '');
        if (!name || isRefRow(name)) continue;
        const score = firstNum(r[avgIdx]);
        if (score === undefined) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({ model: guardSnapshot(name), score: round(score, 2) });
      }
    }
    if (rows.length < 12) throw new Error(`socialbench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
