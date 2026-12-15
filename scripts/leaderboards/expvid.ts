import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/OpenGVLab/ExpVid';
const FEED = 'https://raw.githubusercontent.com/OpenGVLab/ExpVid/main/README.md';

export default {
  benchmark: 'expvid',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official ExpVid repository README (arXiv:2510.11606).',
  headline: 'Plain unweighted mean accuracy (%) across L1 Perception, L2 Procedural, and L3 Reasoning levels on ExpVid scientific experiment videos from the official repository README.',
  parts: {
    l1Perception: 'L1 (Perception)',
    l2Procedural: 'L2 (Procedural)',
    l3Reasoning: 'L3 (Reasoning)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 6 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /L1\s*\(Perception\)/i.test(cleanCell(g[0]?.[1] ?? '')) && /L3\s*\(Reasoning\)/i.test(cleanCell(g[0]?.[3] ?? '')),
    );
    if (!t) throw new Error('expvid: Summary of Performance table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = cleanCell(r[0] ?? '').replace(/\s*\((?:Proprietary|Open-Source)\)\s*$/i, '').trim();
      if (!raw || isRefRow(raw)) continue;
      const l1 = firstNum(r[1]);
      const l2 = firstNum(r[2]);
      const l3 = firstNum(r[3]);
      if (l1 === undefined || l2 === undefined || l3 === undefined) continue;
      const mean = Math.round(((l1 + l2 + l3) / 3) * 10) / 10;
      rows.push({
        model: guardSnapshot(raw),
        score: mean,
        metrics: { l1Perception: l1, l2Procedural: l2, l3Reasoning: l3 },
      });
    }
    if (rows.length !== 5) throw new Error(`expvid: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
