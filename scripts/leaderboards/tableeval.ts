import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/wenge-research/TableEval';
const FEED = 'https://raw.githubusercontent.com/wenge-research/TableEval/main/README.md';

export default {
  benchmark: 'tableeval',
  static: 'paper',
  aliases: { 'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024' },
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the TableEval repository README (arXiv:2506.03949).',
  headline: 'TableEval average score (0 to 100, higher is better) across six multilingual hierarchical spreadsheet reasoning dimensions from the repository README.',
  parts: {
    multiTurn: { name: 'Multi-turn Conversation', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseHtmlTables(md).find(
      (g) => /information retrieval/i.test((g[0] ?? []).join(' ')) && /\bavg\b/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('tableeval: Avg results table not found');
    const avgIdx = t[0].findIndex((h) => /^avg$/i.test(cleanCell(h)));
    if (avgIdx < 0) throw new Error('tableeval: Avg column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[avgIdx]);
      if (score === undefined) continue;
      const multiTurn = firstNum(r[t[0].findIndex(h => cleanCell(h) === 'Multi-turn Conversation')]);
      rows.push({ model: guardSnapshot(name), score: round(score, 2), ...(multiTurn !== undefined ? { metrics: { multiTurn } } : {}) });
    }
    if (rows.length < 10) throw new Error(`tableeval: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
