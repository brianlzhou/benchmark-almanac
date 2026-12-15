import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/QDRhhhh/SciVer';
const FEED = 'https://raw.githubusercontent.com/QDRhhhh/SciVer/main/README.md';

export default {
  benchmark: 'sciver',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the SciVer repository README (arXiv:2506.15569).',
  headline: 'SciVer multimodal scientific claim verification accuracy (%) across 3,000 expert-annotated examples from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /^model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^accuracy$/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('sciver: Accuracy table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '')
        .replace(/^[^\p{L}\p{N}]+/u, '')
        .replace(/\s*\(OpenAI\)\s*$/i, '')
        .trim();
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 1) });
    }
    if (rows.length < 3) throw new Error(`sciver: expected >=3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
