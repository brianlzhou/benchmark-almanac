import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/zjunlp/ChineseHarm-bench';
const FEED = 'https://raw.githubusercontent.com/zjunlp/ChineseHarm-bench/main/README.md';

export default {
  benchmark: 'chineseharm-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the ChineseHarm-bench repository README (arXiv:2506.10960).',
  headline: 'ChineseHarm-Bench zero-shot prompting Macro-F1 (%) without external knowledge across six harm categories from the repository README (reported 0 to 1 values scaled to percent).',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /macro-f1/i.test((g[0] ?? []).join(' ')) && /strategy/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('chineseharm-bench: Macro-F1 table not found');
    const f1Idx = t[0].findIndex((h) => /macro-f1/i.test(cleanCell(h)));
    if (f1Idx < 0) throw new Error('chineseharm-bench: Macro-F1 column not found');

    const rows: LeaderboardRow[] = [];
    let curModel = '';
    for (const r of t.slice(1)) {
      const mCell = cleanCell(r[0] ?? '').replace(/[🟦🟥🟩🟨]/gu, '').replace(/--+/g, '-').trim();
      if (mCell) curModel = mCell;
      const strat = cleanCell(r[1] ?? '');
      const know = r[2] ?? '';
      if (!curModel || isRefRow(curModel) || !/^prompting$/i.test(strat) || !know.includes('🔴')) continue;
      const raw = firstNum(r[f1Idx]);
      if (raw === undefined) continue;
      rows.push({ model: guardSnapshot(curModel), score: round(raw <= 1 ? raw * 100 : raw, 1) });
    }
    if (rows.length < 6) throw new Error(`chineseharm-bench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
