import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/USTC-StarTeam/RAG-IGBench';
const FEED = 'https://raw.githubusercontent.com/USTC-StarTeam/RAG-IGBench/main/README.md';

export default {
  benchmark: 'rag-igbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the RAG-IGBench repository README (arXiv:2512.05119).',
  headline: 'RAG-IGBench mean interleaved multimodal RAG generation score (0 to 100, higher is better) from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /model family/i.test((g[0] ?? []).join(' ')) && /mean score/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('rag-igbench: Mean score table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 4) throw new Error(`rag-igbench: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
